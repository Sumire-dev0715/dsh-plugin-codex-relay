// Run only with a disposable DSH_HOME and HOME. This invokes the real DSH web profile.
import { execFileSync, spawn } from 'node:child_process'
import { readFileSync, mkdtempSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import http from 'node:http'
const home = process.env.HOME
assert.equal(process.env.DSH_HOME, join(home, 'dsh'))
assert.ok(existsSync(join(home, '.disposable-remote-test')), 'Need dedicated test HOME with marker')
const project = mkdtempSync(join(home, 'smoke-'))
const ctl = (...args) => execFileSync(process.execPath, ['dist/ctl.js', ...args], { stdio: 'pipe' })
ctl('off')
ctl('init')
const key = readFileSync(join(home, '.config/dsh-remote-tools/access.key'), 'utf8').trim()
const url = 'http://127.0.0.1:18765/v1/'
async function request(action, data = {}, status = 200, signal = AbortSignal.timeout(30000)) {
  const r = await fetch(url + action, {
    method: 'POST',
    headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' },
    body: JSON.stringify(data),
    signal,
  })
  const obj = await r.json()
  assert.equal(r.status, status, JSON.stringify(obj).slice(0, 160))
  return obj.value
}
const quiet = {
  PATH: process.env.PATH,
  DSH_HOME: process.env.DSH_HOME,
  HOME: home,
  LANG: 'C.UTF-8',
  SHELL: '/bin/bash',
  TERM: 'dumb',
  USER: process.env.USER,
}
const proc = spawn('dsh', ['web', '--port', '3080', '--no-open'], {
  cwd: project,
  env: quiet,
  stdio: 'ignore',
})
const closed = once(proc, 'exit')
const site = http.createServer((req, res) => {
  res.setHeader('content-type', 'text/html')
  res.end(
    '<title>DSH</title><input><button onclick="this.innerText=document.querySelector(\'input\').value">Go</button>',
  )
})
try {
  site.listen(0, '127.0.0.1')
  await once(site, 'listening')
  await delay(1500)
  assert.equal(
    await fetch(url + 'health').then(
      () => true,
      () => false,
    ),
    false,
    'must be off initially',
  )
  ctl(
    'on',
    project,
    '--minutes=5',
    '--permission=workspace-write',
    '--site=' + site.address().port,
    '--chromium=' + process.env.CHROMIUM,
  )
  for (let i = 0; i < 55; i++) {
    assert.equal(proc.exitCode, null, 'DSH stopped')
    if (await request('health').catch(() => null)) break
    await delay(1000)
  }
  assert.equal((await request('health')).write, true)
  ctl('check')
  const path = 'check-' + Date.now() + '.txt'
  await request('write', { path, revision: null, content: 'before' })
  const { revision } = await request('read', { path })
  await request('edit', { path, revision, old: 'before', replacement: 'after' })
  assert.equal(readFileSync(resolve(project, path), 'utf8'), 'after')
  console.log('DSH create, read and edit passed')
  const shell = await request('bash', { command: 'printf remote-ok' })
  assert.equal(shell.exitCode, 0)
  assert.equal(shell.stdout.text, 'remote-ok')
  console.log('DSH bash passed')
  const mock = await request('bash', { command: 'ssh() { printf "%s" "$*"; }; ssh vps hostname' })
  assert.equal(mock.stdout.text, 'vps hostname')
  await request('bash', { command: 'sleep 3; touch late', timeoutMs: 300 }, 504)
  await delay(3200)
  assert.equal(existsSync(join(project, 'late')), false)
  // Close the original HTTP connection before receiving an ID. Find the
  // running job on a fresh connection, then verify a retry cannot spawn twice.
  const seconds = process.env.DSH_LONG_TEST ? 95 : 8
  const command = {
    command: `printf begin; sleep ${seconds}; printf end >&2; exit 3`,
    requestId: 'long-run',
  }
  const disconnect = new AbortController()
  const pending = request('bash', command, 200, disconnect.signal)
  await delay(300)
  assert.equal((await request('health')).version, '0.7.0')
  const [job] = await request('jobs')
  assert.equal(job.requestId, command.requestId)
  disconnect.abort()
  await assert.rejects(pending, { name: 'AbortError' })
  assert.equal((await request('bash', command)).id, job.id)
  await request('bash', { command: 'echo blocked' }, 409)
  const files = await Promise.all([request('read', { path }), request('read', { path })])
  assert.ok(files.every(file => file.totalLines === 1))
  await delay(5400)
  const first = await request('poll', { id: job.id })
  assert.equal(first.status, 'running', JSON.stringify(first))
  assert.equal(first.log, 'begin')
  console.log('DSH reconnect, concurrent health/read and incremental output passed')
  await delay((seconds - 5) * 1000)
  const last = await request('poll', { id: job.id, cursor: first.next })
  assert.equal(last.status, 'completed', JSON.stringify(last))
  assert.equal(last.exitCode, 3)
  assert.equal(last.log, 'end')
  console.log('DSH long command passed', seconds, 'seconds')
  const detached = await request('bash', { command: 'sleep 9; touch after-cancel' })
  assert.equal(detached.status, 'running')
  await request('cancel', { id: detached.id })
  await delay(4200)
  assert.equal((await request('poll', { id: detached.id })).status, 'cancelled')
  assert.equal(existsSync(join(project, 'after-cancel')), false)
  console.log('DSH promoted job cancellation passed')
  const view = await request('preview', {
    steps: [
      { action: 'fill', selector: 'input', value: 'done' },
      { action: 'click', selector: 'button' },
    ],
    screenshot: true,
  })
  assert.equal(view.text, 'done')
  assert.ok(Buffer.from(view.jpeg, 'base64').length > 2000)
  console.log('Browser form, click and screenshot passed')
  const revoked = await request('bash', { command: 'sleep 8; touch after-revoke' })
  assert.equal(revoked.status, 'running')
  ctl('off')
  await delay(1800)
  assert.equal(
    await fetch(url + 'health').then(
      () => true,
      () => false,
    ),
    false,
  )
  await delay(1800)
  assert.equal(existsSync(join(project, 'after-revoke')), false)
  console.log('Listener revoked and running command stopped')
  for (const mode of ['read-only', 'danger-full-access']) {
    ctl('on', project, '--permission=' + mode, '--minutes=2')
    for (let i = 0; i < 50; i++) {
      if ((await request('health').catch(() => null))?.permission === mode) break
      await delay(250)
    }
    assert.equal((await request('health')).permission, mode)
    assert.deepEqual(await request('jobs'), [])
    await request('poll', { id: revoked.id }, 404)
    const output = await request('bash', { command: 'printf check; printf warning >&2; exit 7' })
    assert.equal(output.exitCode, 7)
    assert.equal(output.stdout.text, 'check')
    assert.equal(output.stderr.text, 'warning')
    const status = mode === 'read-only' ? 403 : 200
    await request('bash', { command: 'touch mode-test' }, status)
    assert.equal(existsSync(join(project, 'mode-test')), mode !== 'read-only')
    console.log('DSH permission verified', mode)
    ctl('off')
    await delay(1600)
  }
} finally {
  ctl('off')
  site.close()
  if (proc.exitCode === null) proc.kill('SIGTERM')
  const timer = setTimeout(() => proc.kill('SIGKILL'), 10000)
  await closed
  clearTimeout(timer)
}

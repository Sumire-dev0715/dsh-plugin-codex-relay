import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, linkSync, symlinkSync, rmSync, readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { once } from 'node:events'

const temp = mkdtempSync(join(process.cwd(), '.test-'))
process.env.HOME = temp
const root = join(temp, 'project')
mkdirSync(root)
writeFileSync(join(root, 'a.txt'), 'test')
symlinkSync('/etc', join(root, 'escape'))
writeFileSync(join(temp, 'secret'), 'x')
linkSync(join(temp, 'secret'), join(root, 'alias'))
const { loadGrant, home } = await import('../dist/config.js')
const { service } = await import('../dist/server.js')
function ctl(...args) {
  const r = spawnSync(process.execPath, ['dist/ctl.js', ...args], { encoding: 'utf8' })
  assert.equal(r.status, 0, r.stderr)
}
const calls = []
const runner = {
  async close() {},
  async run(name, args) {
    calls.push({ name, args })
    if (name === 'read') return { lines: [{ number: 1, text: 'test' }], totalLines: 1 }
    return { exitCode: 0 }
  },
}
let api, origin, key, sink
async function start(...args) {
  if (api) await api.close()
  ctl('on', root, ...args)
  const auth = loadGrant()
  key = auth.key
  api = service(auth, runner, undefined, () => sink)
  api.server.listen(0, '127.0.0.1')
  await once(api.server, 'listening')
  origin = 'http://127.0.0.1:' + api.server.address().port
}
async function post(op, data = {}, status = 200, headers = {}) {
  const r = await fetch(origin + '/v1/' + op, {
    method: 'POST',
    body: JSON.stringify(data),
    headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key, ...headers },
  })
  const json = await r.json()
  assert.equal(r.status, status, op + ': ' + JSON.stringify(json).slice(0, 180))
  return json.value
}
test.after(async () => {
  if (api) await api.close()
  rmSync(temp, { recursive: true, force: true })
})
test('disabled after init, token required, no cross-site requests', async () => {
  ctl('init')
  assert.throws(loadGrant)
  await start()
  await post('health', {}, 401, { authorization: 'Bearer bad' })
  await post('health', {}, 403, { origin: 'https://example.org' })
  await post('health', {}, 415, { 'content-type': 'text/plain' })
  assert.equal((await post('health')).write, false)
})
test('reject traversal, sensitive paths, link escapes and special operations', async () => {
  const before = calls.length
  for (const path of [
    '../secret',
    '/etc/passwd',
    '.env',
    'nest/../a.txt',
    '.git/config',
    'alias',
    'escape/passwd',
    'a\\b',
    'id_rsa',
    'x.pem',
  ])
    await post('read', { path }, 403)
  await post('list', { path: 'escape' }, 403)
  await post('bash', { command: 'anything' }, 403)
  await post('task', { name: 'test' }, 404)
  await post('preview', { path: '/' }, 403)
  await post('write', { path: 'a.txt', content: 'x' }, 403)
  assert.equal(calls.length, before)
})
test('reject large bodies', async () => {
  await post('write', { content: 'a'.repeat(132000) }, 413)
})
test('read before changing, reject stale and replayed revisions', async () => {
  await start('--write')
  const path = 'a.txt',
    edit = { path, old: 'test', replacement: 'hi' }
  await post('edit', edit, 409)
  await post('write', { path, revision: null, content: 'x' }, 409)
  const first = await post('read', { path })
  writeFileSync(join(root, path), 'external edit')
  await post('edit', { ...edit, revision: first.revision }, 409)
  const { revision } = await post('read', { path })
  await post('edit', { ...edit, revision })
  assert.equal(calls.at(-1).name, 'edit')
  await post('edit', { ...edit, revision }, 409)
  await post('write', { path: 'new.txt', revision: null, content: 'x' })
  assert.equal(calls.at(-1).name, 'write')
})
test('reject unexpected preview origin and actions', async () => {
  await start('--site=5173', '--chromium=' + process.execPath)
  await post('preview', { path: '//example.com' }, 400)
  await post('preview', { steps: [{ action: 'eval', selector: 'body' }] }, 400)
})
test('rotation revokes old grant, audit omits bodies and credentials', async () => {
  ctl('rotate')
  await post('health', {}, 403)
  const log = readFileSync(join(home, 'audit.jsonl'), 'utf8')
  assert.ok(!log.includes(key) && !log.includes('a.txt'))
})
test('DSH panel is owner-only and same-origin, never a remote control route', async () => {
  const { mountPanel } = await import('../dist/panel.js')
  let handler
  mountPanel(
    {
      webServer: {
        register(opts) {
          assert.equal(opts.auth, 'required')
          handler = opts.handler
        },
      },
    },
    () => false,
    () => {},
  )
  for (const [kind, origin] of [
    ['guest', 'http://localhost:3080'],
    ['owner', 'https://host.ts.net'],
    ['owner', 'http://evil.example'],
  ]) {
    const res = { setHeader() {}, end() {} }
    await handler(
      {
        method: 'POST',
        headers: { 'x-insp-panel': '1', host: 'localhost:3080', origin, 'sec-fetch-site': 'same-origin' },
      },
      res,
      { principal: { kind } },
    )
    assert.equal(res.statusCode, 403)
  }
  await start()
  await post('agents', {}, 403)
  await post('agent', { prompt: 'not shared' }, 403)
  await post('on', { write: true }, 404)
  await post('permit', { name: 'test' }, 404)
  await post('task', { name: 'test' }, 404)
})
test('invalid agent settings are rejected', async () => {
  const { validate } = await import('../dist/config.js')
  const grant = loadGrant().grant
  assert.throws(
    () => validate({ ...grant, agent: { preset: '', routes: ['invalid'], writable: false } }),
    /bad_models/,
  )
})
test('bash requires a new explicit mode and accepts no tool or escalation overrides', async () => {
  await start('--write')
  assert.equal((await post('health')).bash, false)
  await post('bash', { command: 'true' }, 403)
  for (const permission of ['read-only', 'workspace-write', 'danger-full-access']) {
    await start('--permission=' + permission)
    const health = await post('health')
    assert.equal(health.permission, permission)
    assert.equal(health.write, permission !== 'read-only')
    const command = 'printf example'
    const before = calls.length
    for (const data of [{command: ''}, {command, timeoutMs: 28800001}, {command, workdir: '/'},
      {command, sandbox_permissions: 'danger-full-access'}, {command, run_in_background: true}])
      await post('bash', data, 400)
    assert.equal(calls.length, before)
    await post('bash', {command})
    assert.equal(calls.at(-1).name, 'bash')
    assert.equal(calls.at(-1).args.command, command)
  }
  assert.ok(!readFileSync(join(home, 'audit.jsonl'), 'utf8').includes('printf example'))
})

test('command handles are private to one active Bash grant', async () => {
  await start()
  for (const action of ['jobs', 'poll', 'cancel']) await post(action, {}, 403)
  await start('--permission=read-only')
  const input = { command: 'printf test', requestId: 'recovery' }
  await post('bash', { ...input, requestId: 'bad id' }, 400)
  const before = calls.length
  const first = await post('bash', input)
  assert.equal((await post('bash', input)).id, first.id)
  assert.equal(calls.length, before + 1)
  await post('bash', { ...input, command: 'changed' }, 409)
  await post('poll', { id: first.id, cursor: -1 }, 400)
  await post('poll', { id: first.id, owner: 'other' }, 400)
  await post('cancel', { id: first.id, signal: 'SIGKILL' }, 400)
  assert.equal((await post('jobs'))[0].id, first.id)
  assert.ok(!JSON.stringify(await post('jobs')).includes(input.command))
  await start('--permission=read-only')
  assert.deepEqual(await post('jobs'), [])
  await post('poll', { id: first.id }, 404)
  await post('cancel', { id: first.id }, 404)
})


test('reply is authenticated, limited and scoped to this grant', async () => {
  await start('--permission=read-only')
  const data = { id: 'a'.repeat(32), text: '完成' }
  await post('reply', data, 401, { authorization: 'Bearer bad' })
  await post('reply', data, 403)
  await post('reply', { ...data, text: '字'.repeat(22000) }, 400)
  await post('reply', { ...data, command: 'ignored' }, 400)
  sink = { deliver(grant, id, text) {
    assert.equal(grant, loadGrant().grant.id)
    if (id !== data.id) return 'unknown'
    return text === data.text ? 'accepted' : 'conflict'
  } }
  assert.deepEqual(await post('reply', data), { accepted: true })
  await post('reply', { ...data, id: 'b'.repeat(32) }, 404)
  await post('reply', { ...data, text: 'changed' }, 409)
  sink = undefined
})

test('continuous grants require explicit owner choice and the original plugin instance', async t => {
  const { mountPanel } = await import('../dist/panel.js')
  const { Readable } = await import('node:stream')
  const session = {}
  function mount(lifetime) {
    let handler
    mountPanel({ webServer: { register(opts) { handler = opts.handler } } }, () => false, () => {},
      undefined, undefined, lifetime)
    return async (input, status = 200) => {
      const req = Readable.from([Buffer.from(JSON.stringify(input))])
      req.method = 'POST'
      req.headers = {
        host: 'localhost:3080', origin: 'http://localhost:3080', 'content-type': 'application/json',
        'sec-fetch-site': 'same-origin', 'x-insp-panel': '1',
      }
      let out
      const res = { statusCode: 200, setHeader() {}, end(data) { out = JSON.parse(data) } }
      await handler(req, res, { principal: { kind: 'owner' } })
      assert.equal(res.statusCode, status)
      return out
    }
  }
  ctl('off')
  ctl('init')
  const control = mount(session)
  const input = { action: 'on', root, permission: 'read-only' }
  for (const duration of [{}, { minutes: 481 }, { minutes: null }, { continuous: 'true' }, { minutes: 1, continuous: true }]) {
    await control({ ...input, ...duration }, 400)
  }
  const now = Date.now()
  t.mock.timers.enable({ apis: ['Date'], now })
  const timed = await control({ ...input, minutes: 480 })
  assert.equal(timed.active.until, now + 8 * 3600000)
  t.mock.timers.tick(8 * 3600000)
  assert.throws(() => loadGrant(session), /expired/)
  const { active, saved } = await control({ ...input, continuous: true })
  assert.equal(active.until, null)
  assert.equal(saved.continuous, undefined)
  assert.equal(active.write, false)
  t.mock.timers.tick(30 * 86400000)
  assert.equal(loadGrant(session).grant.id, active.id)
  assert.throws(() => loadGrant(), /session_ended/)
  assert.equal((await mount({})({ action: 'state' })).active, undefined)
  const server = service(loadGrant(session), runner, undefined, undefined, session)
  assert.ok(server.current())
  const renewed = await control({ ...input, continuous: true })
  assert.notEqual(renewed.active.id, active.id)
  assert.equal(server.current(), false)
  await server.close()
  await control({ action: 'off' })
  assert.equal(session.id, undefined)
  assert.throws(() => loadGrant(session))
})

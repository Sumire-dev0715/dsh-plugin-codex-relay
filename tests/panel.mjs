// End-to-end with a private disposable profile and a loopback-only model fixture.
import { chromium } from 'playwright-core'
import { spawn, execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { setTimeout as pause } from 'node:timers/promises'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import http from 'node:http'
const home = process.env.HOME
assert.equal(process.env.DSH_HOME, join(home, 'dsh'))
assert.ok(existsSync(join(home, '.disposable-remote-test')))
const root = join(home, 'project')
mkdirSync(root, { recursive: true })
const ctl = (...args) => execFileSync(process.execPath, ['dist/ctl.js', ...args], { stdio: 'pipe' })
ctl('off')
ctl('init')
const key = readFileSync(join(home, '.config/dsh-remote-tools/access.key'), 'utf8').trim()
const requests = []
const mock = http.createServer(async (req, res) => {
  let data = ''
  for await (const chunk of req) data += chunk
  const input = JSON.parse(data)
  requests.push({ model: input.model, context: JSON.stringify(input.messages) })
  res.writeHead(200, { 'Content-Type': 'text/event-stream' })
  for (const [delta, finish_reason] of [
    [{ role: 'assistant', content: '' }, null],
    [{ content: 'mock-' + requests.length }, null],
    [{}, 'stop'],
  ]) {
    res.write(
      'data: ' +
        JSON.stringify({
          choices: [{ delta, index: 0, finish_reason }],
          model: input.model,
          usage: { prompt_tokens: 6, completion_tokens: 3 },
        }) +
        '\n\n',
    )
  }
  res.end('data: [DONE]\n\n')
})
mock.listen(0, '127.0.0.1')
await once(mock, 'listening')
const patch = join(home, 'mock.yml')
writeFileSync(
  patch,
  '- id: llm-pi-ai\n  config:\n    providers:\n      opencode-go:\n        apiKeyEnv: LOCAL_TEST_KEY\n        baseURL: http://127.0.0.1:' +
    mock.address().port +
    '/v1\n',
)
const proc = spawn('dsh', ['web', '--patch', patch, '--port', '3080', '--no-open'], {
  cwd: root,
  env: {
    HOME: home,
    DSH_HOME: process.env.DSH_HOME,
    PATH: process.env.PATH,
    LOCAL_TEST_KEY: 'fixture',
    LANG: 'C.UTF-8',
    TERM: 'dumb',
    USER: process.env.USER,
    SHELL: '/bin/bash',
  },
  stdio: ['ignore', 'pipe', 'pipe'],
})
const closed = once(proc, 'exit')
let startup = ''
for (const stream of [proc.stdout, proc.stderr])
  stream.on('data', (c) => {
    if (startup.length < 12000) startup += String(c)
  })
const rpc = async (op, data = {}, code = 200) => {
  const res = await fetch('http://127.0.0.1:18765/v1/' + op, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(15000),
  })
  const json = await res.json()
  assert.equal(res.status, code, op + ' ' + JSON.stringify(json).slice(0, 150))
  return json.value
}
async function verify(job, answer) {
  for (let i = 0; i < 45; i++) {
    const r = await rpc('result', { id: job.id })
    if (r.status !== 'running') {
      assert.equal(r.answer, answer)
      return
    }
    await pause(450)
  }
  throw Error('result timeout')
}
let browser
try {
  let url
  for (let i = 0; i < 60; i++) {
    url = startup.match(/http:\/\/127.0.0.1:3080\/\?token=[^\s]+/)?.[0]
    if (url) break
    assert.equal(proc.exitCode, null, 'DSH failed to start')
    await pause(1000)
  }
  assert.ok(url, 'DSH startup timed out')
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM, chromiumSandbox: true })
  const p = await browser.newPage({ locale: 'zh-CN' })
  p.setDefaultTimeout(15000)
  await p.goto(url, { waitUntil: 'domcontentloaded' })
  await p.getByRole('button', { name: '账号菜单' }).waitFor()
  const intro = p.getByText('继续', { exact: true })
  if (
    (await intro
      .last()
      .isVisible()
      .catch(() => false)) ||
    (await intro
      .last()
      .waitFor({ timeout: 5000 })
      .then(
        () => true,
        () => false,
      ))
  )
    await intro.last().click()
  await p.getByRole('button', { name: 'Dot 对话' }).click()
  const click = (t) => p.getByText(t, { exact: true }).last().click()
  await p.getByRole('button', { name: '连接设置', exact: true }).click()
  await p.getByRole('button', { name: '远程工具', pressed: true }).waitFor()
  const panel = p.locator('.insp-panel')
  await panel.getByText(/首次连接/).click()
  await panel.getByText(/Sumire-dev0715\/dsh-plugin-codex-relay/).waitFor()
  assert.equal(await panel.getByLabel('安装脚本').count(), 0)
  await panel.getByRole('button', { name: '复制检查要求', exact: true }).waitFor()
  await panel.getByLabel('Tailscale HTTPS 地址').fill('https://host.demo.ts.net')
  await panel.getByRole('button', { name: '复制地址' }).waitFor()
  await panel.getByText(/首次连接/).click()
  const field = panel.locator('.path-field input')
  await field.waitFor()
  assert.equal(await panel.getByText('有效期内可重复执行').count(), 0)
  await field.fill(root)
  const permission = panel.getByLabel('远程会话权限')
  assert.equal(await permission.inputValue(), 'read-only')
  await permission.selectOption('workspace-write')
  await panel.getByLabel('允许委派给本机 Agent').check()
  const alternate = 'opencode-go/deepseek-v4-pro'
  assert.equal(
    await panel.locator('.model-row .name').first().textContent(),
    'opencode-go/deepseek-v4.1-flash',
  )
  await panel.getByRole('button', { name: /添加模型/ }).click()
  const addDialog = panel.getByRole('dialog', { name: '添加模型' })
  await addDialog.getByLabel('本机供应商').selectOption('opencode-go')
  await addDialog.getByRole('button', { name: /deepseek-v4-pro/ }).click()
  await addDialog.getByRole('button', { name: '完成' }).click()
  assert.equal(await panel.locator('.model-row').count(), 2)
  const continuous = panel.getByLabel('持续授权', { exact: true })
  assert.equal(await continuous.isChecked(), false)
  await continuous.check()
  assert.equal(await panel.getByLabel('有效期（分钟）').count(), 0)
  await click('开启持续授权')
  await panel.getByText('本机已监听').waitFor()
  assert.equal(await panel.getByText('当前项目 · 单次许可').count(), 0)
  assert.equal(await panel.getByText('本次最多委派次数').count(), 0)
  console.log('Web settings and local authorization passed')
  const health = await rpc('health')
  assert.equal(health.permission, 'workspace-write')
  assert.equal(health.until, null)
  assert.match(health.grantId, /^[a-f0-9-]{36}$/)
  await panel.getByText(/持续授权 · 重启后失效/).waitFor()
  ctl('check')
  const running = await rpc('bash', { command: "printf 'panel-log-ok'; sleep 45" })
  const task = panel.getByRole('region', { name: '运行中任务' })
  await task.getByRole('button', { name: '查看日志' }).click()
  await task.getByText('panel-log-ok', { exact: true }).waitFor()
  await task.getByRole('button', { name: '停止命令' }).click()
  await task.waitFor({ state: 'detached' })
  assert.equal((await rpc('poll', { id: running.id })).status, 'cancelled')
  assert.equal(requests.length, 0)
  console.log('Owner panel log and stop passed without model requests')
  await rpc('agent', { model: 'bad/model', prompt: 'forbidden' }, 403)
  await rpc('agent', { session: 'not-shared', prompt: 'forbidden' }, 403)
  const job = await rpc('agent', { prompt: 'PING1' })
  await verify(job, 'mock-1')
  const next = await rpc('agent', { session: job.session, prompt: 'PING2' })
  await verify(next, 'mock-2')
  assert.ok(requests[1].context.includes('PING1'))
  assert.equal(requests[0].model, 'deepseek-v4.1-flash')
  await rpc(
    'agent',
    { session: job.session, model: alternate, prompt: 'Do not change an existing model' },
    409,
  )
  const second = await rpc('agent', { prompt: 'Independent task', model: alternate })
  await verify(second, 'mock-3')
  assert.notEqual(second.session, job.session)
  assert.equal(requests[2].model, 'deepseek-v4-pro')
  assert.ok(!requests[2].context.includes('PING1'))
  if (process.env.LOCAL_PANEL_CAPTURE === '1') await p.screenshot({ path: join(home, 'panel.png') })
  await panel.getByText('授权对话（2）').waitFor()
  await panel.getByRole('button', { name: /添加对话/ }).click()
  const addSessionDialog = panel.getByRole('dialog', { name: '添加对话' })
  await addSessionDialog.getByLabel('搜索对话').waitFor()
  await addSessionDialog.getByRole('button', { name: '完成' }).click()
  await continuous.uncheck()
  await click('应用并重新计时')
  await pause(3000)
  assert.ok((await rpc('health')).until > Date.now())
  const again = await rpc('agent', { session: job.session, prompt: 'PING3' })
  await verify(again, 'mock-4')
  assert.equal(requests.length, 4)
  assert.ok(requests[3].context.includes('PING2'))
  console.log('New, continued and re-shared session passed')
  await click('立即断开')
  await panel.getByText('未授权', { exact: true }).waitFor()
  assert.equal(await panel.getByText('有效期内可重复执行').count(), 0)
  assert.equal(await panel.getByText('当前项目 · 单次许可').count(), 0)
  assert.equal(await permission.inputValue(), 'read-only')
  await permission.selectOption('danger-full-access')
  const dialog = p.waitForEvent('dialog')
  const attempt = click('开启授权')
  await (await dialog).dismiss()
  await attempt
  await panel.getByText('未授权', { exact: true }).waitFor()
  console.log('Revocation and full permission cancellation passed')
} catch (e) {
  throw Error(e.message.replace(/token=[^\s&]+/g, 'redacted').slice(0, 540))
} finally {
  await browser?.close()
  ctl('off')
  mock.close()
  mock.closeAllConnections()
  if (proc.exitCode === null) proc.kill('SIGTERM')
  const timer = setTimeout(() => proc.kill('SIGKILL'), 10000)
  await closed
  clearTimeout(timer)
}

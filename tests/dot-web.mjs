import { windowServer } from '../src/dot/vps.js'
import { linuxAction } from '../src/dot/browser.js'
import { randomBytes } from 'node:crypto'
import { chromium } from 'playwright-core'
import { spawn, execFileSync } from 'node:child_process'
import { join, resolve } from 'node:path'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { setTimeout as pause } from 'node:timers/promises'
import { once } from 'node:events'
import assert from 'node:assert/strict'

const home = process.env.HOME
assert.equal(process.env.DSH_HOME, join(home, 'dsh'))
assert.ok(existsSync(join(home, '.disposable-remote-test')))
const project = join(home, 'dot-project')
const config = join(home, '.config/dsh-dot-bridge')
mkdirSync(project, { recursive: true })
mkdirSync(config, { recursive: true })
writeFileSync(join(config, 'google.json'), JSON.stringify({
  installed: { client_id: 'test', client_secret: 'fixture' },
}))
const remote = process.cwd()
const ctl = (...args) => execFileSync(process.execPath, [join(remote, 'dist/ctl.js'), ...args], { stdio: 'pipe' })
let proc, closed, browser
async function stop() {
  if (proc.exitCode === null) proc.kill('SIGTERM')
  const timer = setTimeout(() => proc.kill('SIGKILL'), 10000)
  await closed
  clearTimeout(timer)
  proc = undefined
}
async function start() {
  proc = spawn('dsh', ['web', '--port', '3080', '--no-open'], {
    cwd: project,
    env: {
      HOME: home, DSH_HOME: process.env.DSH_HOME, PATH: process.env.PATH,
      USER: process.env.USER, LANG: 'C.UTF-8', SHELL: '/bin/bash',
      NODE_OPTIONS: '--import=' + resolve('tests/dot-fixture.mjs'),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  closed = once(proc, 'exit')
  let startup = ''
  for (const stream of [proc.stdout, proc.stderr]) stream.on('data', c => {
    if (startup.length < 40000) startup += String(c)
  })
  let url
  for (let i = 0; i < 60; i++) {
    url = startup.match(/http:\/\/127.0.0.1:3080\/\?token=[^\s]+/)?.[0]
    if (url) break
    assert.equal(proc.exitCode, null, 'DSH failed to start')
    await pause(1000)
  }
  assert.ok(url, 'DSH startup timed out')
  return url
}

try {
  const url = await start()
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM, chromiumSandbox: true })
  const page = await browser.newPage({ locale: 'zh-CN', colorScheme: 'dark' })
  page.setDefaultTimeout(15000)
  let consents = 0
  await page.context().route('https://accounts.google.com/**', async route => {
    consents++
    const auth = new URL(route.request().url())
    assert.equal(auth.searchParams.get('code_challenge_method'), 'S256')
    const target = new URL(auth.searchParams.get('redirect_uri'))
    assert.equal(target.hostname, '127.0.0.1')
    target.searchParams.set('state', auth.searchParams.get('state'))
    target.searchParams.set('code', 'fixture')
    assert.ok((await fetch(target)).ok)
    await route.fulfill({ body: 'fixture' })
  })
  const launcher = page.getByRole('button', { name: 'Dot 对话' })
  async function openDot(url) {
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    await page.getByRole('button', { name: '账号菜单' }).waitFor()
    const intro = page.getByText('继续', { exact: true }).last()
    if (await intro.waitFor({ timeout: 4000 }).then(() => true, () => false)) await intro.click()
    // First launch may open an additional welcome sheet above the sidebar.
    await launcher.waitFor()
    // A second sheet can appear after the button becomes actionable.
    for (let attempt = 0; ; attempt++) {
      try {
        await launcher.click({ timeout: 2500 })
        break
      } catch (err) {
        if (attempt >= 5 || err.name !== 'TimeoutError') throw err
        const sheet = page.locator('[role="presentation"]:visible').filter({
          has: page.locator('[class*="_mask"]:visible'),
        }).last()
        if (!await sheet.isVisible()) continue
        const dismiss = sheet.getByRole('button', {
          name: /^(继续|知道了|稍后|关闭|跳过|我知道了|暂不|稍后再说|下一步|完成)$/,
        }).last()
        if (await dismiss.isVisible()) await dismiss.click()
        else if (attempt % 2 === 0) await page.keyboard.press('Escape')
        else await sheet.locator('[class*="_mask"]:visible').last().click({ position: { x: 5, y: 5 } })
      }
    }
  }
  await openDot(url)
  const box = page.locator('.dotbox')
  const click = name => box.getByRole('button', { name, exact: true }).click()
  const shot = async name => {
    if (process.env.RELAY_SHOTS) await page.screenshot({ path: join(process.env.RELAY_SHOTS, name + '.png') })
  }
  await box.getByText('项目授权').waitFor()
  await shot('remote')
  await click('选择文件夹')
  await page.getByRole('dialog').filter({ hasNot: page.locator('section .insp-panel') }).last().waitFor()
  await page.keyboard.press('Escape')
  await box.getByText('项目授权').waitFor()
  const panel = box.locator('.insp-panel')
  const continuous = panel.getByLabel('持续授权', { exact: true })
  await panel.locator('.path-field input').fill(project)
  await continuous.check()
  await click('开启持续授权')
  await panel.getByText('本机已监听').waitFor()
  await panel.getByText(/持续授权 · 重启后失效/).scrollIntoViewIfNeeded()
  await panel.locator('h2').scrollIntoViewIfNeeded()
  await shot('continuous')
  await click('Gmail 与 Dot')
  await click('启用 Dot 对话')
  assert.equal(await box.getByLabel('工具仓库').count(), 0)
  await box.getByLabel('你的 Dot 邮箱').fill('test@dotmail.com')
  await click('远程工具')
  await box.getByText('项目授权').waitFor()
  await click('Gmail 与 Dot')
  assert.equal(await box.getByLabel('你的 Dot 邮箱').inputValue(), 'test@dotmail.com')
  const rememberGmail = box.getByRole('checkbox', { name: '记住我' })
  const savedToken = join(config, 'gmail.session')
  assert.equal(await rememberGmail.isChecked(), false)
  const forget = box.getByRole('button', { name: '清除保存的授权', exact: true })
  await box.getByText(/外部测试状态.*7 天有效期/).waitFor()
  await rememberGmail.check()
  await shot('login')
  await click('连接 Gmail')
  await box.getByText('user@example.com', { exact: true }).waitFor()
  assert.equal(existsSync(savedToken), false)
  assert.equal(await rememberGmail.count(), 0)
  await shot('setup')
  await click('确认账号并保存')
  await box.getByText('Gmail 已连接', { exact: true }).waitFor()
  await forget.waitFor()
  assert.equal(await rememberGmail.count(), 0)
  assert.ok(existsSync(savedToken))
  await shot('remember')
  // Restart the actual DSH process with the same disposable home.
  await page.goto('about:blank')
  await stop()
  await openDot(await start())
  await box.getByText('Gmail 已连接', { exact: true }).waitFor()
  assert.equal(consents, 1)
  console.log('Gmail automatic restore after DSH restart passed')
  await click('连接设置')
  await panel.getByText('未授权', { exact: true }).waitFor()
  assert.equal(await continuous.isChecked(), false)
  assert.ok(await panel.getByLabel('有效期（分钟）').isVisible())
  assert.throws(() => ctl('check'))
  console.log('Continuous remote authorization ended on DSH restart')
  await click('Gmail 与 Dot')
  await forget.click()
  await forget.waitFor({ state: 'hidden' })
  assert.equal(existsSync(savedToken), false)
  assert.equal(await rememberGmail.count(), 0)
  await box.getByText('Gmail 已连接', { exact: true }).waitFor()
  await click('Dot')
  await box.getByLabel('给 Dot 发邮件').fill('给 Dot 的问候')
  await box.getByLabel('给 Dot 发邮件').press('Enter')
  await box.getByText(/给 Dot 的问候/).waitFor()
  await click('检查来信')
  await box.getByText(/你好！今天想聊点什么/).waitFor()
  assert.equal(await box.locator('.members button').count(), 0)
  await shot('direct')
  await click('新聊天')
  await box.getByText('请先在「连接设置 → 远程工具」中授权项目').waitFor()
  assert.equal(await box.locator('.members button').count(), 0)
  assert.equal(await box.getByText('关联已有任务').count(), 0)
  await box.getByText(/首条消息会让 Dot 在 pod 新建 Codex 对话/).waitFor()
  assert.equal(await box.locator('.welcome button').count(), 0)
  assert.equal(await box.locator('textarea').inputValue(), '')
  await shot('new-chat')
  {
    const key = readFileSync(join(home, '.config/dsh-remote-tools/access.key'), 'utf8').trim()
    ctl('on', project, '--minutes=5', '--permission=read-only')
    await box.locator('textarea').fill('测试任务')
    await box.getByText('请先在「连接设置 → 远程工具」中授权项目').waitFor({ state: 'hidden' })
    await shot('new')
    const options = box.getByRole('button', { name: '模型与推理', exact: true })
    const model = box.getByRole('button', { name: '选择模型', exact: true })
    const effort = box.getByLabel('推理强度', { exact: true })
    const area = box.locator('textarea')
    const initial = await area.evaluate(el => el.clientHeight)
    assert.equal(await area.evaluate(el => getComputedStyle(el).resize), 'none')
    await area.fill('多行输入测试\\n'.repeat(30))
    assert.ok(await area.evaluate(el => el.clientHeight) > initial)
    await area.fill('测试任务')
    assert.equal(await area.evaluate(el => el.clientHeight), initial)
    const png = await box.screenshot()
    const picker = box.locator('input[type=file]')
    await picker.setInputFiles([
      { name: '截图.png', mimeType: 'image/png', buffer: png },
      { name: 'private.txt', mimeType: 'text/plain', buffer: Buffer.from('private') },
    ])
    await area.evaluate(el => {
      const clip = new DataTransfer()
      clip.items.add(new File(['file'], 'remove.txt', { type: 'text/plain' }))
      el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: clip, bubbles: true, cancelable: true }))
    })
    await click('移除 remove.txt')
    await click('使用邮件发送图片：关')
    await box.locator('.email-images').hover()
    assert.match(await box.locator('.email-images').evaluate(el => getComputedStyle(el, '::after').content), /使用邮件发送图片：开/)
    await shot('email')
    assert.deepEqual(await box.locator('.route').allInnerTexts(), ['邮件','Tailscale'])
    await page.keyboard.press('Control+Shift+M')
    assert.equal(await model.innerText(), 'GPT-6.3 Astra')
    assert.equal(await effort.getAttribute('aria-valuetext'), '低')
    assert.equal(await box.locator('.reset-level').count(), 0)
    await page.mouse.move(5, 5)
    await shot('model-low')
    await model.click()
    assert.equal(await box.locator('.model-list button').count(), 9)
    assert.doesNotMatch(await box.locator('.model-list').innerText(), /默认模型|自定义模型/)
    await click('GPT-6.3 Astra')
    assert.equal(await effort.getAttribute('max'), '6')
    await effort.press('End')
    assert.equal(await effort.getAttribute('aria-valuetext'), '持续')
    await model.click()
    await shot('models')
    await click('GPT-6.2 Sol')
    assert.equal(await effort.getAttribute('max'), '5')
    assert.equal(await effort.getAttribute('aria-valuetext'), '低')
    await model.click()
    await click('GPT-6.3 Astra')
    await effort.press('Home')
    await effort.press('ArrowRight')
    await click('Fast')
    await page.mouse.move(5, 5)
    await shot('preferences')
    await options.click()
    await area.press('Shift+Enter')
    assert.equal(await area.inputValue(), '测试任务\n')
    await area.fill('测试任务')
    await area.evaluate(el => el.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Enter', code: 'Enter', isComposing: true, bubbles: true, cancelable: true,
    })))
    await pause(250)
    assert.equal(await area.inputValue(), '测试任务')
    await area.press('Enter')
    await box.getByText(/邮件已发出/).waitFor()
    await box.getByText(/正在建立对话/).waitFor()
    assert.equal(await box.getByText(/手动确认|确认绑定/).count(), 0)
    await box.locator('textarea').fill('测试追问')
    assert.equal(await box.getByRole('button', { name: '发送追问' }).isEnabled(), false)
    await area.press('Enter')
    assert.equal(await area.inputValue(), '测试追问')
    await shot('pending')
    const view = await page.evaluate(async () => {
      const rpc = async selected => (await fetch('/dot-bridge/control', {
        method: 'POST', headers: { 'X-Dot-Bridge': '1', 'Content-Type': 'application/json' },
        body: JSON.stringify({ op: 'view', selected }),
      })).json()
      return rpc((await rpc()).chats[0].id)
    })
    assert.equal(await box.locator('.email-images').getAttribute('aria-pressed'), 'false')
    assert.equal(await box.locator('.attachments').count(), 0)
    const part = async () => fetch('http://127.0.0.1:18765/v1/attachment', {
      method: 'POST', headers: { authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: view.turns[0].id, index: 0, offset: 0 }),
    })
    const chunk = (await (await part()).json()).value
    assert.equal(chunk.name, 'private.txt')
    assert.equal(chunk.count, 1)
    assert.equal(Buffer.from(chunk.data, 'base64').toString(), 'private')
    await click('检查来信')
    const letters = box.locator('.letter')
    const history = box.locator('.history')
    await box.getByRole('status').filter({ hasText: '云环境缺少 client.py' }).waitFor()
    assert.equal(await letters.count(), 2)
    assert.equal(await box.locator('.letter[open]').count(), 0)
    assert.doesNotMatch(await history.innerText(), /等待回传|请新建独立|任务 ID|失败原因/)
    await shot('stopped')
    await letters.last().locator('summary').first().click()
    assert.match(await history.innerText(), /失败原因/)
    assert.doesNotMatch(await history.innerText(), /个人助理|请新建独立|任务 ID/)
    await shot('expanded')
    await letters.last().getByText('查看完整邮件').click()
    assert.match(await history.innerText(), /请新建独立/)
    await letters.last().locator('summary').first().click()
    const response = await fetch('http://127.0.0.1:18765/v1/reply', {
      method: 'POST', headers: { authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: view.turns[0].id, text: '回传成功' }),
    })
    assert.equal(response.status, 200)
    assert.equal((await part()).status, 404)
    await box.getByText(/回传成功/).waitFor()
    await click('检查来信')
    await box.getByText(/Dot 已收到任务/).first().waitFor()
    assert.equal(await box.locator('.notice').count(), 0)
    assert.equal(await box.locator('.letter[open]').count(), 0)
    await shot('reply')
    let fail = 'sync'
    const control = '**/dot-bridge/control'
    await page.route(control, route => {
      if (fail && route.request().postDataJSON().op === fail) {
        const error = fail === 'sync' ? '连接 Google 超时' : '模拟本机请求超时'
        fail = ''
        return route.fulfill({ status: 500, json: { error } })
      }
      return route.continue()
    })
    await click('检查来信')
    await box.getByText('收信延迟').waitFor()
    assert.equal(await box.locator('.warning').count(), 0)
    await shot('delayed')
    await click('检查来信')
    await box.getByText('Gmail 已连接').waitFor()
    fail = 'view'
    const warning = box.getByRole('alert').filter({ hasText: '模拟本机请求超时' })
    await warning.waitFor()
    await warning.waitFor({ state: 'hidden' })
    await page.unroute(control)
    assert.equal(await box.locator('textarea').inputValue(), '测试追问')
    assert.equal(await box.getByRole('button', { name: '发送追问' }).isEnabled(), true)
    await click('新建文件夹')
    await box.getByLabel('文件夹名称').fill('工作')
    await click('创建')
    await click('管理文件夹 工作')
    await box.getByLabel('文件夹名称').fill('个人工作')
    await click('保存')
    await click('聊天操作 远程连接测试')
    await box.getByRole('button', { name: '移动到', exact: true }).hover()
    const targets = box.getByRole('group', { name: '目标文件夹' })
    await targets.waitFor()
    const menu = await box.getByRole('group', { name: '聊天操作' }).boundingBox()
    assert.ok((await targets.boundingBox()).x >= menu.x + menu.width)
    await shot('move')
    await targets.getByRole('button', { name: '个人工作' }).click()
    await box.locator('.folder').last().getByText('远程连接测试').waitFor()
    await click('默认文件夹')
    assert.equal(await box.locator('.chat').evaluate(el => [...el.childNodes].some(n => n.nodeType === 3 && n.textContent === '0')), false)
    await shot('folders')
    await click('个人工作')
    assert.equal(await box.locator('.members button').count(), 0)
    await click('个人工作')
    await click('按名称排序')
    await box.getByText('名称', { exact: true }).waitFor()
    await shot('by-name')
    await click('按最近时间排序')
    await click('Dot 收件箱')
    await box.locator('.inbox .letter').first().waitFor()
    assert.equal(await box.locator('.letter[open]').count(), 0)
    assert.match(await letters.first().innerText(), /任务已停止/)
    await shot('inbox')
    await page.setViewportSize({ width: 390, height: 760 })
    await shot('mobile')
    assert.ok(await box.evaluate(el => el.scrollWidth <= el.clientWidth + 1))
    assert.ok(await history.evaluate(el => el.scrollWidth <= el.clientWidth + 1))
    await letters.first().locator('summary').first().click()
    assert.match(await history.innerText(), /失败原因/)
    assert.doesNotMatch(await history.innerText(), /请新建独立/)
    await click('检查来信')
    await pause(3200)
    assert.equal(await box.locator('.letter[open]').count(), 1)
    await click('聊天菜单')
    assert.equal(await box.locator('nav .more').first().evaluate(el => getComputedStyle(el).opacity !== '0'), true)
    await shot('mobile-nav')
    await click('聊天操作 远程连接测试')
    await click('移动到')
    await targets.waitFor()
    await shot('mobile-move')
    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')
    await click('管理文件夹 个人工作')
    await click('删除')
    await click('确认删除')
    await box.locator('.folder').first().getByText('远程连接测试').waitFor()
    await click('远程连接测试')
    await box.getByText(/回传成功/).waitFor()
    assert.equal(await box.locator('.letter[open]').count(), 0)
    await shot('mobile-chat')
    await options.click()
    assert.equal(await model.innerText(), 'GPT-6.3 Astra')
    assert.equal(await effort.getAttribute('aria-valuetext'), '中')
    await effort.press('ArrowRight')
    await click('Fast')
    await page.mouse.move(5, 5)
    await shot('mobile-preferences')
    assert.ok(await box.locator('footer').evaluate(el => el.scrollWidth <= el.clientWidth + 1))
    await options.click()
    await area.evaluate(el => {
      const drop = new DataTransfer()
      drop.items.add(new File([new Uint8Array([137,80,78,71,13,10,26,10])], 'new.png', { type: 'image/png' }))
      el.dispatchEvent(new DragEvent('drop', { dataTransfer: drop, bubbles: true, cancelable: true }))
    })
    assert.deepEqual(await box.locator('.route').allInnerTexts(), ['Tailscale'])
    await area.fill('测试追问')
    await area.press('Enter')
    await box.getByText(/邮件已发出/).waitFor()
    await click('聊天菜单')
    await click('新聊天')
    await box.getByText('今天想让 Codex 做什么？').waitFor()
    await options.click()
    assert.equal(await model.innerText(), 'GPT-6.3 Astra')
    assert.equal(await effort.getAttribute('aria-valuetext'), '低')
    await options.click()
    await click('聊天菜单')
    await click('远程连接测试')
    await options.click()
    assert.equal(await model.innerText(), 'GPT-6.3 Astra')
    assert.equal(await effort.getAttribute('aria-valuetext'), '高')
    await model.click()
    await click('GPT-6.2 Sol')
    await options.click()
    await click('聊天菜单')
    await click('聊天操作 远程连接测试')
    await click('重命名')
    await box.getByLabel('聊天名称').fill('测试记忆')
    await click('保存')
    await box.getByRole('button', { name: '测试记忆', exact: true }).waitFor()
    await page.setViewportSize({ width: 1280, height: 720 })
    await click('关闭')
    await launcher.click()
    await click('测试记忆')
    await options.click()
    assert.equal(await model.innerText(), 'GPT-6.2 Sol')
    assert.equal(await effort.getAttribute('aria-valuetext'), '高')
    await options.click()
    await click('聊天操作 测试记忆')
    await click('删除')
    await shot('delete')
    await click('取消')
    await click('聊天操作 测试记忆')
    await click('删除')
    await click('确认删除')
    await box.getByText('今天想让 Codex 做什么？').waitFor()
    assert.equal(await box.locator('.members button').count(), 0)
    await page.setViewportSize({ width: 390, height: 760 })
    await click('聊天菜单')
    await click('连接设置')
    await box.getByText('本机已监听').waitFor()
    assert.ok(await box.locator('.connections .history:visible').evaluate(el => el.scrollWidth <= el.clientWidth + 1))
    await shot('mobile-remote')
    await click('Gmail 与 Dot')
    await click('退出登录')
    await rememberGmail.waitFor()
    assert.equal(await rememberGmail.isChecked(), false)
    await rememberGmail.check()
    await click('连接 Gmail')
    await forget.waitFor()
    assert.ok(existsSync(savedToken))
    await click('退出登录')
    await rememberGmail.waitFor()
    assert.equal(existsSync(savedToken), false)
    await click('停用 Dot')
    await box.getByRole('button', { name: '启用 Dot 对话' }).waitFor()
    assert.equal(existsSync(savedToken), false)
    const disabled = await fetch('http://127.0.0.1:18765/v1/reply', {
      method: 'POST', headers: { authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: view.turns[0].id, text: '回传成功' }),
    })
    assert.equal(disabled.status, 403)
    console.log('Dot consent, delivery, mailbox, mobile and opt-out passed')
    if (process.env.RELAY_TEST_SSH) {
      const {sshLab}=await import('./ssh-web.mjs')
      const vps=await browser.newContext({serviceWorkers:'block'})
      await vps.route('**/*',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><meta charset=utf-8>
        <main><div id="prompt-textarea" contenteditable="true"></div>
        <button onclick="window.message=document.querySelector('div').innerText">发送</button></main>`}))
      const target=await vps.newPage()
      await target.goto('https://chatgpt.com/local/01234567-89ab-cdef-0123-456789abcdef')
      const secret=randomBytes(32).toString('hex')
      const lab=await sshLab(windowServer(secret,req=>linuxAction(target,req)),secret)
      try {
        writeFileSync(join(home,'ssh.conf'),readFileSync(lab.config),{mode:0o600})
        await page.setViewportSize({width:1280,height:800})
        await click('网页连接')
        await click('VPS · SSH')
        await click('检查连接')
        await box.getByText(/输入栏为空/).waitFor()
        await shot('web-ssh')
        await click('新聊天')
        await box.getByLabel('聊天名称').fill('浏览器会话')
        await click('识别当前网页')
        await click('绑定当前网页')
        await box.getByText('浏览器会话',{exact:true}).first().waitFor()
        await box.locator('textarea').fill('真实 SSH 模拟任务')
        await box.locator('textarea').press('Enter')
        await box.getByText(/等待 Tailscale 回传/).waitFor()
        const sent=await target.evaluate(()=>window.message)
        assert.ok(sent.endsWith('真实 SSH 模拟任务'))
        const turn=sent.match(/reply --turn ([0-9a-f]{32})/)[1]
        const reply=await fetch('http://127.0.0.1:18765/v1/reply',{
          method:'POST',headers:{authorization:'Bearer '+key,'Content-Type':'application/json'},
          body:JSON.stringify({id:turn,text:'SSH 测试回传成功'}),
        })
        assert.equal(reply.status,200)
        await box.getByText(/SSH 测试回传成功/).waitFor()
        await shot('web-result')
        await page.setViewportSize({width:390,height:760})
        await shot('mobile-web')
        assert.ok(await box.locator('.chat').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
        console.log('DSH owner UI -> real SSH -> Linux browser fixture -> authenticated Relay reply passed')
      } finally {lab.close();await vps.close()}
    }
  }
} catch (err) {
  console.error(err.stack?.split('\n').find(line => line.includes('dot-web.mjs:')))
  throw Error(err.message.replace(/token=[^\s&]+/g, 'redacted').slice(0, 1100))
} finally {
  ctl('off')
  await browser?.close()
  if (proc) await stop()
}

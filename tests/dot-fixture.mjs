// Loaded only by the disposable DSH child. No real Google requests.
import child from 'node:child_process'
import { syncBuiltinESMExports } from 'node:module'
import { promisify } from 'node:util'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'

assert.ok(existsSync(join(process.env.HOME, '.disposable-remote-test')))
// A disposable SSH client config pins the test host and only permits loopback.
// DSH is launched with a temporary HOME, but OpenSSH consults the passwd entry.
const originalExec = child.execFile
const execute = promisify(originalExec)
child.execFile = (...args) => originalExec(...args)
Object.defineProperty(child.execFile, promisify.custom, { value(cmd, args, ...rest) {
  if (cmd === '/usr/bin/ssh') args = ['-F',join(process.env.HOME,'ssh.conf'),...args]
  return execute(cmd,args,...rest)
}, configurable:true })
syncBuiltinESMExports()
const original = globalThis.fetch
let subject, direct
const messages = {
  '123': 'Dot 已收到任务，独立 Codex 云端对话已创建并启动，使用已配置的 pod 环境。\n\n任务标题：远程连接测试\n任务 ID：01234567-89ab-cdef-0123-456789abcdef',
  '124': '本次任务已按要求停止。\n\n任务 ID：01234567-89ab-cdef-0123-456789abcdef\n链接：https://chatgpt.com/codex/01234567-89ab-cdef-0123-456789abcdef\n\n失败原因：pod 云环境缺少 /workspace/.dsh-codex-relay/client.py，无法启动健康检查。'
}
const footer = '\n\n---\n由 ChatGPT 中的个人助理 dot 发送。\n\nOn Monday, user@example.com wrote:\n> 请新建独立 Codex 云端对话。'

globalThis.fetch = async (input, options) => {
  const url = new URL(input.url || input)
  if (url.host === 'oauth2.googleapis.com') {
    if (options.body.get('grant_type') === 'refresh_token') {
      assert.equal(options.body.get('refresh_token'), 'fixture-refresh')
      return Response.json({ access_token: 'fixture', expires_in: 3600 })
    }
    assert.equal(options.body.get('code'), 'fixture')
    assert.ok(options.body.get('code_verifier'))
    return Response.json({ access_token: 'fixture', refresh_token: 'fixture-refresh', expires_in: 3600 })
  }
  if (url.host !== 'gmail.googleapis.com') return original(input, options)
  assert.equal(options.headers.Authorization, 'Bearer fixture')
  if (url.pathname.endsWith('/profile')) return Response.json({ emailAddress: 'user@example.com' })
  if (url.pathname.endsWith('/messages/send')) {
    const raw = Buffer.from(JSON.parse(options.body).raw, 'base64url').toString()
    const next = raw.match(/^Subject: (.+)$/m)[1]
    const mixed = raw.includes('multipart/mixed')
    const text = raw.split('\r\n\r\n')[mixed ? 2 : 1].split('\r\n--')[0]
    const body = Buffer.from(text, 'base64').toString()
    if (next.startsWith('[Dot] ')) {
      assert.equal(body, '给 Dot 的问候')
      direct = next
      return Response.json({ threadId: 'personal' })
    }
    assert.ok(body.includes('Sumire-dev0715/dsh-plugin-codex-relay') && body.includes('SHA-256'))
    assert.ok(body.includes('client.py health') && body.includes('reply --turn ' + next.split(' ')[1]))
    assert.ok(body.includes('模型「GPT-6.3 Astra」'))
    if (!subject) {
      assert.ok(mixed && raw.includes('image/png') && !raw.includes('private.txt'))
      assert.match(body, /service_tier=Fast/)
      assert.match(body, /attachments --turn [0-9a-f]{32} 获取本轮 1 个/)
      assert.ok(body.includes('新建独立') && body.endsWith('测试任务') && body.includes('推理强度「Medium」'))
    } else {
      assert.ok(!mixed && body.includes('service_tier=Standard'))
      assert.match(body, /attachments --turn [0-9a-f]{32} 获取本轮 1 个/)
      assert.notEqual(next, subject)
      assert.equal(next.split(' ')[0], subject.split(' ')[0])
      assert.ok(body.includes('仅继续原 Codex 对话 01234567-89ab-cdef-0123-456789abcdef'))
      assert.ok(!body.includes('个人工作') && !body.includes('默认文件夹'))
      assert.ok(body.endsWith('测试追问') && body.includes('推理强度「High」'))
    }
    subject = next
    return Response.json({ threadId: 'fake' })
  }
  if (url.pathname.endsWith('/messages')) return Response.json({ messages: [
    ...(subject ? [{ id: '124' }, { id: '123' }] : []), ...(direct ? [{ id: '125' }] : []),
  ] })
  const id = url.pathname.split('/').at(-1)
  if (id === '125') return Response.json({
    id, threadId: 'personal', internalDate: String(Date.now()),
    payload: {
      headers: [{ name: 'From', value: 'test@dotmail.com' }, { name: 'Subject', value: 'Re: ' + direct }],
      mimeType: 'text/plain', body: { data: Buffer.from('你好！今天想聊点什么？' + footer).toString('base64url') },
    },
  })
  if (Object.hasOwn(messages, id)) return Response.json({
    id, threadId: 'fake', internalDate: String(Date.now() - (id === '123' ? 60000 : 0)),
    payload: {
      headers: [{ name: 'From', value: 'test@dotmail.com' }, { name: 'Subject', value: 'Re: ' + subject }],
      mimeType: 'text/plain', body: { data: Buffer.from(messages[id] + footer).toString('base64url') },
    },
  })
  throw Error('unexpected Gmail route')
}

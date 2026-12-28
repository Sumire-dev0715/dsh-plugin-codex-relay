import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { bridge, owner } from '../dist/dot/index.js'

test('only local DSH owners can manage Dot', () => {
  const headers = {
    host: 'localhost:3080', origin: 'http://localhost:3080', 'sec-fetch-site': 'same-origin',
    'content-type': 'application/json', 'x-dot-bridge': '1',
  }
  const req = { headers, method: 'POST' }
  const peer = { principal: { kind: 'owner' } }
  assert.ok(owner(req, peer))
  assert.ok(!owner(req, {}))
  headers.origin = 'https://example.com'
  assert.ok(!owner(req, peer))
})

test('simulated send, reply, ambiguous timeout and restart', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'dot-test-'))
  const current = () => ({ id: 'g', root: '/test', until: 42 })
  let calls = 0
  const gmail = {
    status: () => ({ identity: 'me@example.org' }), disconnect() {},
    api: () => async route => {
      if (route.startsWith('messages?')) return { messages: [{ id: 'new' }] }
      if (route === 'messages/new?format=full') return {
        id: 'new', threadId: 't', internalDate: String(Date.now()), payload: {
          headers: [{ name: 'From', value: config.dot }], mimeType: 'text/plain',
          body: { data: Buffer.from('任务 ID：01234567-89ab-cdef-0123-456789abcdef').toString('base64url') },
        },
      }
      calls++
      if (calls > 1) throw Error('timeout')
      return { threadId: 't' }
    },
  }
  let app = bridge(dir, current, gmail)
  t.after(() => { app.close(); rmSync(dir, { recursive: true, force: true }) })
  const config = { sender: 'me@example.org', dot: 'test@dotmail.com', repo: 'org/repo', env: 'pod' }
  await app.control({ op: 'save', config })
  const input = { op: 'send', config, prompt: '测试', id: '1'.repeat(32), grant: 'g' }
  await assert.rejects(app.control({ ...input, grant: 'stale' }))
  await assert.rejects(app.control({ ...input, config: { ...config, dot: 'other@dotmail.com' } }))
  const { selected } = await app.control({ ...input, model: 'GPT-6.3 Astra', effort: '中' })
  assert.equal(app.sink.deliver('g', input.id, '完成'), 'accepted')
  const follow = { ...input, id: '2'.repeat(32), chatId: selected }
  await assert.rejects(app.control(follow), /等待 Dot/)
  await assert.rejects(app.control({ op: 'bind', config, chatId: selected, task: '01234567-89ab-cdef-0123-456789abcdef' }))
  await app.control({ op: 'sync' })
  assert.ok((await app.control(follow)).warning)
  await assert.rejects(app.control(follow))
  assert.equal(calls, 2)
  app.close()
  app = bridge(dir, current, gmail)
  const { turns } = await app.control({ op: 'view', selected })
  assert.equal(turns[0].answer, '完成')
  assert.equal(turns[0].model, 'GPT-6.3 Astra')
  assert.equal(turns[0].effort, 'Medium')
  assert.equal(turns[1].model, 'GPT-6.3 Astra')
  assert.equal(turns[1].effort, 'Low')
  assert.equal(turns[1].status, 'unknown')
})

test('Dot gets plain mail without a grant, model instructions or a Codex conversation', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'dot-only-'))
  const config = { sender: 'user@example.com', dot: 'test@dotmail.com', env: 'pod' }
  const input = { op: 'direct', id: '9'.repeat(32), config, prompt: '你好\n请直接回复。' }
  const sent = []
  const gmail = {
    status: () => ({ identity: config.sender }), disconnect() {},
    api: () => async (path, data) => {
      if (path === 'messages/send') {
        sent.push(Buffer.from(data.raw, 'base64url').toString())
        return { threadId: 'dot-thread' }
      }
      if (path.startsWith('messages?')) return { messages: [{ id: 'new' }] }
      return { id: 'new', threadId: 'dot-thread', internalDate: String(Date.now() + 1), payload: {
        headers: [{ name: 'From', value: config.dot }], mimeType: 'text/plain',
        body: { data: Buffer.from('直接回信').toString('base64url') },
      } }
    },
  }
  const app = bridge(dir, () => null, gmail)
  t.after(() => { app.close(); rmSync(dir, { recursive: true, force: true }) })
  await app.control({ op: 'save', config })
  await assert.rejects(app.control({ ...input, op: 'send' }), /授权/)
  await assert.rejects(app.control({ ...input, config: { ...config, dot: 'other@dotmail.com' } }))
  await assert.rejects(app.control({ ...input, prompt: '   ' }))
  assert.equal((await app.control(input)).selected, 'dot')
  await assert.rejects(app.control(input), /已提交/)
  assert.equal(sent.length, 1)
  assert.equal(Buffer.from(sent[0].split('\r\n\r\n')[1], 'base64').toString(), input.prompt)
  assert.equal(app.sink.deliver('g', input.id, 'no'), 'unknown')
  await app.control({ op: 'sync' })
  const view = await app.control({ op: 'view', selected: 'dot' })
  assert.equal(view.chats.length, 0)
  assert.deepEqual(view.direct.map(m => m.body), [input.prompt, '直接回信'])
})

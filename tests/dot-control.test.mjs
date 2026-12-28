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
    api: () => async () => {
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
  assert.ok((await app.control(follow)).warning)
  await assert.rejects(app.control(follow))
  assert.equal(calls, 2)
  app.close()
  app = bridge(dir, current, gmail)
  const { turns } = await app.control({ op: 'view', selected })
  assert.equal(turns[0].answer, '完成')
  assert.equal(turns[0].model, 'GPT-6.3 Astra')
  assert.equal(turns[0].effort, '中')
  assert.equal(turns[1].model, null)
  assert.equal(turns[1].status, 'unknown')
})

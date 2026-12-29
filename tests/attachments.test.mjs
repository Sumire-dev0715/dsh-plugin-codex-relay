import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { bridge } from '../dist/dot/index.js'
import { attachments, transferQueue } from '../dist/dot/attachments.js'
import { preferences } from '../dist/dot/core.js'

const photo = { name: '截图.png', type: 'image/png', data: 'iVBORw0KGgo=' }
const file = { name: 'private.txt', type: 'text/plain', data: Buffer.from('private').toString('base64') }
const config = { sender: 'owner@example.com', dot: 'fixture@dotmail.com', env: 'pod' }
const scope = { id: 'grant', root: '/demo', until: Date.now() + 600000 }
const input = { op: 'send', config, grant: scope.id, prompt: '看看附件', id: '1'.repeat(32), files: [photo, file] }

async function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'relay-test-'))
  const sent = []
  const app = bridge(dir, () => scope, {
    status: () => ({ identity: config.sender }), disconnect() {},
    api: () => async (_, { raw }) => { sent.push(Buffer.from(raw, 'base64url').toString()); return { threadId: 't' } },
  })
  t.after(() => { app.close(); rmSync(dir, { recursive: true, force: true }) })
  await app.control({ op: 'save', config })
  return { app, sent }
}

test('default mail contains only the retrieval instruction, not names or bytes', async t => {
  const { app, sent } = await fixture(t)
  const { selected } = await app.control({ ...input, tier: 'Fast' })
  const text = Buffer.from(sent[0].split('\r\n\r\n')[1], 'base64').toString()
  assert.match(text, /service_tier=Fast/)
  assert.match(text, new RegExp('attachments --turn ' + input.id + ' 获取本轮 2'))
  assert.doesNotMatch(text, /截图|private/)
  assert.doesNotMatch(sent[0], /multipart/)
  const view = await app.control({ op: 'view', selected })
  assert.equal(view.turns[0].tier, 'Fast')
  assert.deepEqual(view.turns[0].files.map(f => f.mail), [false, false])
  assert.ok(!JSON.stringify(view).includes(photo.data))
  const read = app.sink.attachment
  assert.equal(read('bad', input.id, 0, 0), undefined)
  assert.equal(read('grant', 'b'.repeat(32), 0, 0), undefined)
  assert.equal(read('grant', input.id, 0, 0).data, photo.data)
  assert.equal(read('grant', input.id, 1, 0).data, file.data)
  app.sink.deliver('grant', input.id, '完成')
  assert.equal(read('grant', input.id, 0, 0), undefined)
})

test('opt-in mails just the picture, direct Dot mail includes both files', async t => {
  const { app, sent } = await fixture(t)
  await app.control({ ...input, tier: 'Standard', emailImages: true })
  const text = Buffer.from(sent[0].split('\r\n\r\n')[2].split('\r\n--')[0], 'base64').toString()
  assert.match(text, /service_tier=Standard/)
  assert.match(text, /所附的 1 张图片/)
  assert.match(text, /获取本轮 1 个临时附件/)
  assert.match(sent[0], /multipart\/mixed/)
  assert.ok(sent[0].includes(encodeURIComponent(photo.name)) && sent[0].includes(photo.data))
  assert.ok(!sent[0].includes(file.name) && !sent[0].includes(file.data))
  const part = app.sink.attachment(scope.id, input.id, 0, 0)
  assert.equal(part.count, 1)
  assert.equal(part.name, file.name)
  await app.control({ ...input, op: 'direct', id: '2'.repeat(32) })
  assert.ok(sent[1].includes(file.data) && sent[1].includes(photo.data))
  const view = await app.control({ op: 'view', selected: 'dot' })
  assert.equal(view.direct[0].files.length, 2)
})

test('reject unsafe names, invalid images, excessive sizes and invalid tiers', () => {
  for (const bad of [{ ...photo, name: 'x\r\ncc: fake' }, { ...photo, data: file.data }, { ...file, data: '%' },
    { ...file, data: Buffer.alloc(10485761).toString('base64') }]) {
    assert.throws(() => attachments({ files: [bad], emailImages: true }, false))
  }
  assert.throws(() => attachments({ files: Array(11).fill(file) }, true))
  assert.throws(() => preferences({ tier: 'Fast\nnext' }))
})

test('temporary transfer checks offsets and expiration', () => {
  const queue = transferQueue()
  const bytes = Buffer.alloc(524289, 9)
  const { remote } = attachments({ files: [{ ...file, data: bytes.toString('base64') }] }, false)
  queue.reserve(remote, scope)('a')
  assert.equal(queue.read(scope.id, 'a', 0, 1), undefined)
  assert.equal(queue.read(scope.id, 'a', 0, 524288).data, 'CQ==')
  queue.reserve(remote, { ...scope, until: Date.now() - 1 })('b')
  assert.equal(queue.read(scope.id, 'b', 0, 0), undefined)
  queue.clear()
  assert.equal(queue.read(scope.id, 'a', 0, 0), undefined)
})

test('continuous authorization retains the one hour attachment limit', t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() })
  const queue = transferQueue()
  const { remote } = attachments({ files: [file] }, false)
  queue.reserve(remote, { ...scope, until: null })('turn')
  t.mock.timers.tick(3599999)
  assert.ok(queue.read(scope.id, 'turn', 0, 0))
  assert.equal(queue.read('different', 'turn', 0, 0), undefined)
  t.mock.timers.tick(1)
  assert.equal(queue.read(scope.id, 'turn', 0, 0), undefined)
  queue.clear()
})

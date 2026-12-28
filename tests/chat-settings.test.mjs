import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openStore } from '../dist/dot/store.js'
import { bridge } from '../dist/dot/index.js'

const scope = { root: '/demo', id: 'g', until: Date.now() + 60000 }
const first = { model: 'GPT-6.3 Astra', effort: 'Persistent', tier: 'Fast' }
const second = { model: 'GPT-6.2 Sol', effort: 'Medium', tier: 'Standard' }

function temp(t) {
  const dir = mkdtempSync(join(tmpdir(), 'relay-settings-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}

test('preferences survive restart before sending and do not change previous requests', t => {
  const path = join(temp(t), 'test.sqlite')
  let db = openStore(path)
  t.after(() => db.close())
  const a = db.begin('a', scope, { id: 'a'.repeat(32), prompt: 'test', ...second }).turn.chat
  const b = db.begin('a', scope, { id: 'b'.repeat(32), prompt: 'test', ...first }).turn.chat
  const save = { op: 'remember', chatId: a, ...first }
  assert.throws(() => db.organize('other', save))
  assert.throws(() => db.organize('a', { ...save, model: second.model }))
  db.organize('a', save)
  db.organize('a', { ...save, chatId: b, ...second })
  db.organize('a', { op: 'renameChat', name: '本机标题', chatId: a })
  assert.throws(() => db.organize('other', { op: 'renameChat', name: 'x', chatId: a }))
  db.close()
  db = openStore(path)
  assert.deepEqual({ ...db.view('a', a).choices }, first)
  assert.deepEqual({ ...db.view('a', b).choices }, second)
  assert.equal(db.view('a', a).turns[0].model, second.model)
  assert.equal(db.view('other', a).choices, undefined)
  const task = '01234567-89ab-cdef-0123-456789abcdef'
  db.receive('a', { id: '1', subject: 'a'.repeat(32), created: 1, body: '任务 ID：' + task + '\n任务标题：云端标题' })
  assert.equal(db.view('a', a).chats.find(c => c.id === a).title, '本机标题')
  assert.equal(db.begin('a', scope, { chatId: a, id: 'c'.repeat(32), prompt: 'again', ...second }).chat.task, task)
  assert.deepEqual({ ...db.view('a', a).choices }, second)
  assert.throws(() => db.deleteChat('other', a))
  assert.equal(db.deleteChat('a', a).length, 2)
  assert.deepEqual(db.view('a', a).chats.map(c => c.id), [b])
  assert.equal(db.view('a', a).turns.length, 0)
  assert.equal(db.view('a', 'inbox').mails[0].turn, null)
  assert.equal(db.deliver(scope.id, 'a'.repeat(32), 'late'), 'unknown')
  db.receive('a', { id: '2', subject: 'a'.repeat(32), created: 2, body: '任务 ID：' + task })
  assert.equal(db.view('a', '').chats.length, 1)
})

test('deletion requires explicit confirmation, releases queued files and does not contact Gmail', async t => {
  const config = { sender: 'user@example.com', dot: 'test@dotmail.com', env: 'pod' }
  let calls = 0
  const app = bridge(temp(t), () => scope, {
    status: () => ({ identity: config.sender }), disconnect() {},
    api: () => async () => { calls++; return { threadId: 't' } },
  })
  t.after(() => app.close())
  await app.control({ op: 'save', config })
  const id = '1'.repeat(32)
  const { selected: chatId } = await app.control({ op: 'send', config, prompt: '测试', id, grant: scope.id,
    files: [{ name: 'test.txt', data: 'YWJj' }] })
  const remove = { op: 'deleteChat', config, chatId }
  await assert.rejects(app.control(remove))
  await assert.rejects(app.control({ ...remove, confirm: true, config: { ...config, env: 'other' } }))
  assert.ok(app.sink.attachment(scope.id, id, 0, 0))
  await app.control({ ...remove, confirm: true })
  assert.equal(app.sink.attachment(scope.id, id, 0, 0), undefined)
  assert.equal(calls, 1)
})

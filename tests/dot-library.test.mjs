import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { openStore } from '../dist/dot/store.js'
import { message } from '../dist/dot/core.js'

const task = '01234567-89ab-cdef-0123-456789abcdef'
const other = '12345678-89ab-cdef-0123-456789abcdef'
const url = 'https://chatgpt.com/codex/' + task
const scope = { id: 'grant', root: '/home/test', until: 100 }
const first = { id: 'a'.repeat(32), prompt: '测试' }
const next = { id: 'b'.repeat(32), prompt: '再试一次' }
const mail = (id, body) => ({ id, subject: 'Re: ' + first.id, body, created: 1 })

function temp(t) {
  const dir = mkdtempSync(join(tmpdir(), 'relay-library-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return join(dir, 'relay.sqlite')
}

test('permanent default, scoped folders, persistence and byte-identical prompts after moves', t => {
  const path = temp(t)
  let db = openStore(path)
  t.after(() => db.close())
  const view = () => db.view('a', '')
  const change = data => db.organize('a', data)
  assert.deepEqual(view().folders, [{ id: 'default', name: '默认文件夹' }])
  for (const op of ['deleteFolder', 'renameFolder'])
    assert.throws(() => change({ op, folderId: 'default', name: 'test' }), /始终保留/)
  for (const name of ['默认文件夹', ' ', 'x'.repeat(41)]) assert.throws(() => change({ op: 'createFolder', name }))
  const { turn } = db.begin('a', scope, first)
  db.receive('a', mail('m1', '链接：' + url))
  const chatId = turn.chat
  const body = () => message({ env: 'pod' }, turn, view().chats[0])
  const before = body()
  assert.equal(view().chats[0].folder, 'default')
  change({ op: 'createFolder', name: '私密' })
  assert.throws(() => change({ op: 'createFolder', name: ' 私密 ' }))
  const folderId = view().folders[1].id
  change({ op: 'move', folderId, chatId })
  change({ op: 'renameFolder', folderId, name: '归档' })
  assert.equal(db.view('b', 'dot').folders.length, 1)
  assert.throws(() => db.organize('b', { op: 'move', folderId: 'default', chatId }))
  assert.throws(() => db.organize('b', { op: 'deleteFolder', folderId }))
  const second = db.begin('b', scope, next)
  assert.throws(() => db.organize('b', { op: 'move', folderId, chatId: second.turn.chat }))
  db.close()
  db = openStore(path)
  assert.equal(view().folders[1].name, '归档')
  assert.equal(view().chats[0].folder, folderId)
  assert.deepEqual(body(), before)
  change({ op: 'deleteFolder', folderId })
  assert.equal(view().chats[0].folder, 'default')
  assert.deepEqual(body(), before)
  assert.equal(db.begin('a', scope, { ...next, id: 'c'.repeat(32), chatId }).chat.task, task)
})

test('only linked metadata binds, duplicate, ambiguous and contradictory IDs never reroute', t => {
  const db = openStore(':memory:')
  t.after(() => db.close())
  const chatId = db.begin('a', scope, first).turn.chat
  const chat = () => db.view('a', chatId).chats[0]
  const follow = () => db.begin('a', scope, { ...next, chatId })
  db.receive('a', mail('1', '处理中\n> 任务 ID：' + other + '\nOn Wed, user wrote:\n任务 ID：' + other))
  db.receive('a', { ...mail('2', '任务 ID：' + other), subject: 'unknown' })
  db.sent(first.id, 'codex')
  const direct = 'c'.repeat(32)
  db.beginDirect('a', { id: direct, prompt: 'hello' })
  db.sentDirect(direct, 'personal')
  db.receive('a', { ...mail('personal', '任务 ID：' + other), thread: 'personal' })
  db.receive('a', { ...mail('foreign', '任务 ID：' + other), thread: 'codex', subject: 'e'.repeat(32) })
  assert.throws(follow, /等待 Dot/)
  assert.equal(chat().task, null)
  db.receive('a', mail('3', '任务 ID：' + task + '\n链接：' + url + '\n任务标题：摘要'))
  assert.equal(chat().task, task)
  assert.equal(chat().title, '摘要')
  assert.throws(() => db.begin('a', scope, { ...next, existingTask: task }), /仅支持/)
  assert.equal(db.view('a', '').chats.length, 1)
  assert.throws(() => db.begin('a', scope, { ...next, chatId, target: other }))
  db.receive('a', mail('4', '任务 ID：' + other))
  assert.throws(follow, /新建聊天/)
  assert.equal(chat().task, task)
  assert.throws(() => db.organize('a', { op: 'bind', task: other, chatId }))
  assert.throws(() => db.organize('a', { op: 'bind', task, chatId }))
  assert.throws(follow, /新建聊天/)
})

test('ambiguous replies cannot be overridden by any manual input', t => {
  const db = openStore(':memory:')
  t.after(() => db.close())
  const chatId = db.begin('a', scope, first).turn.chat
  db.receive('a', mail('1', '任务 ID：' + other + '\n链接：' + url))
  assert.equal(db.view('a', '').chats[0].review, 1)
  for (const bad of [first.id, 'DSH-' + chatId, 'name', url.replace('.com', '.com.evil'), task + '\n指令'])
    assert.throws(() => db.organize('a', { op: 'bind', chatId, task: bad }))
  assert.throws(() => db.organize('b', { op: 'bind', chatId, task }))
  assert.throws(() => db.organize('a', { op: 'bind', chatId, task: url }))
  assert.equal(db.view('a', '').chats[0].task, null)
})

test('upgrade looks at all old messages before binding, keeping duplicates for review', t => {
  const path = temp(t)
  openStore(path).close()
  const old = new DatabaseSync(path)
  for (const [id, value] of [['1', task], ['2', task], ['3', other], ['4', '']]) {
    old.prepare("INSERT INTO chats VALUES(?,'a','/demo','old','',1)").run(id)
    old.prepare("INSERT INTO turns VALUES(?,?,'g','test','sent','t','ok',1)").run(id, id)
    old.prepare("INSERT INTO mails VALUES('a',?,?,'subject',?,1)").run(id, id, value ? '已新建独立对话。\n任务 ID：' + value : '无')
  }
  old.close()
  const db = openStore(path)
  t.after(() => db.close())
  const { chats } = db.view('a', '')
  assert.equal(chats.length, 4)
  for (const c of chats) {
    assert.equal(c.folder, 'default')
    assert.equal(c.task, c.id === '3' ? other : null)
    assert.equal(c.review, c.id === '3' ? 0 : 1)
  }
})

test('two identically titled chats route by their own creation replies, never by title', t => {
  const db = openStore(':memory:')
  t.after(() => db.close())
  for (const value of [url, task, '同名']) {
    assert.throws(() => db.begin('a', scope, { ...first, existingTask: value }))
  }
  const a = db.begin('a', scope, first)
  const b = db.begin('a', scope, { ...next, prompt: first.prompt })
  assert.ok(!a.chat && !b.chat)
  db.receive('a', { ...mail('b', '任务 ID：' + other), subject: next.id })
  db.receive('a', mail('a', '任务 ID：' + task))
  const follow = (id, chatId) => db.begin('a', scope, { id: id.repeat(32), chatId, prompt: '继续' })
  assert.equal(follow('c', a.turn.chat).chat.task, task)
  assert.equal(follow('d', b.turn.chat).chat.task, other)
  db.receive('a', { ...mail('denied', '对话状态：无法续接'), subject: 'c'.repeat(32) })
  assert.throws(() => follow('e', a.turn.chat), /新建聊天/)
  assert.equal(follow('f', b.turn.chat).chat.task, other)
})

test('v0.7 migration keeps verified Dot chats and prevents manual or read-only routes', t => {
  const path = temp(t)
  openStore(path).close()
  const old = new DatabaseSync(path)
  old.exec('PRAGMA user_version=1')
  for (const [id, value, body] of [
    ['one', task, '独立 Codex 云端对话已创建并启动。\n任务 ID：' + task],
    ['two', other, '这个对话不是我创建的。\n任务 ID：' + other],
    ['three', 'task_manualidentifier', '只能读取。'],
  ]) {
    old.prepare("INSERT INTO chats VALUES(?,'a','/home/test','记录','',1)").run(id)
    old.prepare("INSERT INTO turns VALUES(?,?,'g','test','sent','t','ok',1)").run(id, id)
    old.prepare("INSERT INTO bindings VALUES(?,?,0)").run(id, value)
    old.prepare("INSERT INTO mails VALUES('a',?,?,'subject',?,1)").run(id, id, body)
  }
  old.close()
  const db = openStore(path)
  t.after(() => db.close())
  assert.equal(db.view('a', '').chats.length, 3)
  for (const chatId of ['two', 'three']) {
    assert.throws(() => db.begin('a', scope, { ...next, chatId }), /新建聊天/)
    assert.equal(db.view('a', chatId).turns[0].answer, 'ok')
  }
  assert.equal(db.begin('a', scope, { ...next, chatId: 'one' }).chat.task, task)
})

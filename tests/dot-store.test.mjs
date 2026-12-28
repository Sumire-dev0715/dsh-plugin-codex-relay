import test from 'node:test'
import assert from 'node:assert/strict'
import { message, settings } from '../dist/dot/core.js'
import { openStore } from '../dist/dot/store.js'

const config = settings({ sender: 'User@example.com', dot: 'test@dotmail.com', env: 'pod', repo: 'org/repo' })
const scope = { root: '/demo', id: 'grant', until: 1001 }
const input = { id: 'a'.repeat(32), prompt: '测试' }

test('new and continued conversations, idempotence, isolation and late mail', t => {
  const store = openStore(':memory:')
  t.after(() => store.close())
  const { turn } = store.begin('a', scope, input)
  assert.match(message(config, turn).body, /新建独立/)
  assert.throws(() => store.begin('a', scope, input))
  const next = { ...input, id: 'b'.repeat(32), chatId: turn.chat, target: 'task-42' }
  assert.throws(() => store.begin('b', scope, next))
  assert.throws(() => store.begin('a', { ...scope, root: '/other' }, next))
  const follow = store.begin('a', scope, next)
  assert.match(message(config, follow.turn, follow.chat).body, /仅继续原 Codex 对话 task-42/)
  assert.equal(store.deliver('old', input.id, 'ok'), 'unknown')
  assert.equal(store.deliver(scope.id, input.id, 'ok'), 'accepted')
  assert.equal(store.deliver(scope.id, input.id, 'ok'), 'accepted')
  assert.equal(store.deliver(scope.id, input.id, 'changed'), 'conflict')
  store.sent(turn.id, 'thread')
  const mail = { id: '1', subject: 'Re: task', thread: 'thread', body: '说明', created: 100 }
  store.receive('a', mail)
  store.receive('a', mail)
  store.receive('a', { ...mail, id: '2', thread: 'other', subject: next.id })
  store.receive('a', { ...mail, id: '3', thread: 'other' })
  assert.deepEqual(store.view('a', turn.chat).mails.map(m => m.turn).sort(), [input.id, next.id])
  assert.equal(store.view('a', 'inbox').mails.length, 3)
  assert.equal(store.view('b', turn.chat).turns.length, 0)
  assert.equal(store.view('a', turn.chat).turns[0].answer, 'ok')
})

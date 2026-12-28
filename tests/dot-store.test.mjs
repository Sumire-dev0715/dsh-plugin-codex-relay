import test from 'node:test'
import assert from 'node:assert/strict'
import { initialChoices, message, settings } from '../dist/dot/core.js'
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
  const next = { ...input, id: 'b'.repeat(32), chatId: turn.chat }
  assert.throws(() => store.begin('b', scope, next))
  assert.throws(() => store.begin('a', { ...scope, root: '/other' }, next))
  store.receive('a', { id: '0', subject: input.id, body: '任务 ID：01234567-89ab-cdef-0123-456789abcdef', created: 0 })
  const follow = store.begin('a', scope, next)
  assert.match(message(config, follow.turn, follow.chat).body, /仅继续原 Codex 对话 01234567-89ab-cdef-0123-456789abcdef/)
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
  assert.deepEqual(store.view('a', turn.chat).mails.map(m => m.turn).sort(), [input.id, input.id, next.id])
  assert.equal(store.view('a', 'inbox').mails.length, 4)
  assert.equal(store.view('b', turn.chat).turns.length, 0)
  assert.equal(store.view('a', turn.chat).turns[0].answer, 'ok')
})

test('model requests belong to one turn and do not change routing', t => {
  const db = openStore(':memory:')
  t.after(() => db.close())
  const first = db.begin('a', scope, { ...input, model: ' GPT-6.3 Astra ', effort: '中' })
  const mail = message(config, first.turn)
  const plain = message(config, { ...first.turn, model: '', effort: '' })
  assert.equal(mail.subject, plain.subject)
  assert.match(mail.body, /模型「GPT-6.3 Astra」、推理强度「Medium」/)
  assert.match(mail.body, /无法设置或确认/)
  assert.equal(mail.body.split('\n').filter(line => !/^(Dot 请在提交|请在邮件中注明)/.test(line)).join('\n'), plain.body)
  assert.doesNotMatch(plain.body, /推理强度|模型/)
  db.receive('a', { id: '0', subject: input.id, body: '任务 ID：01234567-89ab-cdef-0123-456789abcdef', created: 0 })
  const follow = db.begin('a', scope, { ...input, id: 'b'.repeat(32), chatId: first.turn.chat, effort: '高' })
  const body = message(config, follow.turn, follow.chat).body
  assert.ok(body.includes('仅继续原 Codex 对话 01234567-89ab-cdef-0123-456789abcdef'))
  assert.match(body, /推理强度「High」/)
  assert.match(body, /模型「GPT-6.3 Astra」/)
  assert.ok(body.includes('reply --turn ' + follow.turn.id))
  const turns = db.view('a', first.turn.chat).turns
  assert.deepEqual(turns.map(m => [m.model, m.effort, m.prompt]), [['GPT-6.3 Astra', 'Medium', '测试'], ['GPT-6.3 Astra', 'High', '测试']])
  assert.equal(db.view('b', first.turn.chat).turns.length, 0)
})

test('reject malformed choices before recording a task', t => {
  const db = openStore(':memory:')
  t.after(() => db.close())
  for (const bad of [{ model: 'gpt-example' }, { model: 'GPT\nnext' }, { model: 3 }, { model: 'a'.repeat(65) }, { effort: '未知' }, { effort: [] }]) {
    assert.throws(() => db.begin('a', scope, { ...input, ...bad }), /模型名称|推理强度/)
  }
  assert.equal(db.view('a', '').chats.length, 0)
  const { turn } = db.begin('a', scope, input)
  assert.match(message(config, turn).body, /设置模型「GPT-6.3 Astra」、推理强度「Low」/)
})

test('new and legacy chat choices always have a listed model and a valid effort', () => {
  const base = { model: 'GPT-6.3 Astra', effort: 'Low', tier: '' }
  assert.deepEqual(initialChoices(), base)
  assert.deepEqual(initialChoices({ model: 'legacy', effort: '' }), base)
  assert.deepEqual(initialChoices({ model: 'GPT-6.2 Sol', effort: 'Persistent' }), { ...base, model: 'GPT-6.2 Sol' })
  assert.deepEqual(initialChoices({ model: '', effort: '高', tier: 'Fast' }), { ...base, effort: 'High', tier: 'Fast' })
})

test('all seven reasoning levels and the Astra-only restriction', t => {
  const store = openStore(':memory:')
  t.after(() => store.close())
  for (const [i, effort] of ['Low', 'Medium', 'High', 'XHigh', 'Max', 'Ultra', 'Persistent'].entries()) {
    const { turn } = store.begin('a', scope, { ...input, id: String(i).repeat(32), model: 'GPT-6.3 Astra', effort })
    assert.ok(message(config, turn).body.includes('推理强度「' + effort + '」'))
  }
  for (const model of ['', 'GPT-6.2 Astra', 'GPT-6.2 Sol']) {
    assert.throws(() => store.begin('a', scope, { ...input, model, effort: 'Persistent' }), /Astra/)
  }
})

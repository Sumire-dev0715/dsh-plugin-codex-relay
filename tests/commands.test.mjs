import assert from 'node:assert/strict'
import test from 'node:test'
import { Commands } from '../dist/commands.js'
import { followJob } from '../dist/native-job.js'

const grant = { permission: 'read-only', until: Date.now() + 600000 }
const input = { command: 'printf ok', requestId: 'operation-1' }
const result = { exitCode: 0, signal: null, stdout: { text: 'ok', truncated: false } }

test('one process, stable ID, incremental output and bounded foreground wait', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const finish = Promise.withResolvers()
  let output, calls = 0
  const commands = new Commands(grant, {
    run(_, args, signal, emit) {
      calls++
      assert.equal(args.timeoutMs, 5000)
      output = emit
      return finish.promise
    },
  })
  const started = commands.start(input)
  const { id } = commands.active()
  assert.equal((await commands.start(input)).id, id)
  await assert.rejects(commands.start({ ...input, command: 'other' }), /request_conflict/)
  await assert.rejects(commands.start({ command: 'other' }), /command_busy/)
  output('first\n', false)
  t.mock.timers.tick(5000)
  assert.equal((await started).status, 'running')
  const first = commands.poll(id)
  assert.equal(first.log, 'first\n')
  output('第二行🌙', false)
  assert.equal(commands.poll(id, first.next).log, '第二行🌙')
  assert.equal(commands.poll(id, first.next).log, '第二行🌙')
  assert.throws(() => commands.poll(id, -1), /invalid_cursor/)
  assert.throws(() => commands.poll('foreign'), /command_not_found/)
  finish.resolve({ exitCode: 7, signal: null })
  await finish.promise
  const saved = await commands.start(input)
  assert.equal(saved.status, 'completed')
  assert.equal(saved.exitCode, 7)
  assert.equal(calls, 1)
  assert.equal(commands.cancel(id).status, 'completed')
  await commands.close()
  assert.deepEqual(commands.list(), [])
})

test('results expire without re-executing known requests or retaining unlimited output', async () => {
  let calls = 0
  const commands = new Commands(grant, { async run(_, args, signal, emit) {
    calls++
    emit('x'.repeat(80000), false)
    return result
  } })
  const { id } = await commands.start(input)
  const page = commands.poll(id)
  assert.equal(page.truncated, true)
  assert.equal(page.log.length, 65536)
  assert.ok(page.log.endsWith('ok'))
  assert.equal(commands.poll(id, page.next).log, '')
  for (let i = 0; i < 16; i++) await commands.start({ command: 'other' })
  assert.equal(commands.list().length, 16)
  await assert.rejects(commands.start(input), /command_result_expired/)
  assert.equal(calls, 17)
})

test('cancellation, deadline and close all stop the worker, and never restart it', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  for (const mode of ['cancel', 'deadline', 'close']) {
    let stopped = 0
    const commands = new Commands(grant, {
      run(_, args, signal) {
        return new Promise((_, reject) => signal.addEventListener('abort', () => {
          stopped++
          reject(signal.reason)
        }))
      },
    })
    const job = commands.start({ ...input, timeoutMs: 120 })
    const { id } = commands.active()
    if (mode === 'close') await commands.close()
    if (mode === 'deadline') t.mock.timers.tick(121)
    if (mode === 'cancel') {
      assert.equal(commands.cancel(id).status, 'stopping')
      commands.cancel(id)
    }
    if (mode === 'deadline') {
      await assert.rejects(job, /command_outcome_unknown/)
      assert.equal(commands.poll(id).status, 'timed_out')
      await assert.rejects(commands.start({ ...input, timeoutMs: 120 }), /command_outcome_unknown/)
    } else {
      assert.equal((await job).status, 'cancelled')
      if (mode === 'cancel') assert.equal((await commands.start({ ...input, timeoutMs: 120 })).id, id)
    }
    assert.equal(stopped, 1)
  }
})

test('native job reads with owner and absolute offset; cancellation targets the same job', async () => {
  const stop = new AbortController()
  const ended = Promise.withResolvers()
  const calls = []
  const jobs = {
    readAt(id, from, owner) {
      calls.push([id, from, owner])
      return { chunks: [{ text: from ? 'end' : 'log' }], next: from + 3, lossy: !from }
    },
    wait: () => ended.promise,
    kill(id, owner) { calls.push([id, owner]); ended.resolve({ status: 'killed' }) },
    remove(id, owner) { calls.push([id, owner]) },
  }
  const lines = []
  const done = followJob(jobs, 'native', 'owner', stop.signal, (...args) => lines.push(args))
  stop.abort()
  await assert.rejects(done, /command_outcome_unknown/)
  assert.deepEqual(calls, [
    ['native', 0, 'owner'], ['native', 'owner'], ['native', 3, 'owner'], ['native', 'owner'],
  ])
  assert.deepEqual(lines, [['log', true], ['end', false]])
})

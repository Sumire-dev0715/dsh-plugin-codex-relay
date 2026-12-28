import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'

const temp = mkdtempSync(join(process.cwd(), '.test-'))
process.env.HOME = temp
const root = join(temp, 'project')
mkdirSync(root)
const { grantFile, loadGrant } = await import('../dist/config.js')
const { service } = await import('../dist/server.js')
const { Conversations } = await import('../dist/conversations.js')
const { rememberedSessions, rememberSession } = await import('../dist/session-store.js')
function ctl(...args) {
  const r = spawnSync(process.execPath, ['dist/ctl.js', ...args], { encoding: 'utf8' })
  assert.equal(r.status, 0, r.stderr)
}
const route = { provider: 'opencode-go', model: 'deepseek-v4.1-flash' }
const live = new Map()
function session(id, current = route) {
  const a = {
    id,
    session: { header: { cwd: root } },
    status: 'idle',
    model: { current: () => current },
    followup() {},
    ctx: { on: () => () => {} },
    cancel() {},
    whenIdle: async () => {},
  }
  live.set(id, a)
  return a
}
const dsh = {
  agents: {
    get: (id) => live.get(id),
    list: () => [...live.values()],
    create: async ({ sessionId, agentOptions }) => {
      const a = session(sessionId, agentOptions)
      return { agent: a, dispose: async () => live.delete(sessionId) }
    },
  },
  permissionPresets: {
    set() {},
    current: () => 'read-only',
    resolve: () => ({ sandbox: 'read-only', approval: 'ask' }),
  },
  sessionTitle: { get: () => ({ title: 'Local chat' }), rename() {} },
  llm: { listProviders: () => [{ id: 'opencode-go' }], listModels: async () => [] },
  agentPresets: { resolve: async () => ({ id: 'default' }), list: async () => [], mount: async () => {} },
  workspaceRegistry: { create: async () => ({ path: root, attachSession: async () => {} }) },
  webServer: { register: () => () => {} },
}
const runner = { async close() {}, async run() { return {} } }

test.after(() => rmSync(temp, { recursive: true, force: true }))

test('authorized conversations persist without invalidating the live service', async () => {
  ctl('init')
  ctl('on', root)
  const base = loadGrant().grant
  writeFileSync(
    grantFile,
    JSON.stringify({
      ...base,
      agent: { routes: ['opencode-go/deepseek-v4.1-flash'], preset: '', writable: false, sessions: [] },
    }),
    { mode: 0o600 },
  )
  const auth = loadGrant()
  const local = session('local-chat')
  const conversations = new Conversations(dsh, auth.grant)
  const api = service(auth, runner, conversations)
  assert.equal(api.current(), true)
  conversations.addSession(local.id)
  assert.deepEqual(loadGrant().grant.agent.sessions, [local.id])
  assert.deepEqual(rememberedSessions(root), [local.id])
  assert.equal(api.current(), true)
  conversations.removeSession(local.id)
  assert.equal(loadGrant().grant.agent.sessions, undefined)
  assert.deepEqual(rememberedSessions(root), [])
  assert.equal(api.current(), true)
  const result = await conversations.dispatch(
    'agent',
    { prompt: 'new remote conversation' },
    new AbortController().signal,
  )
  assert.ok(loadGrant().grant.agent.sessions.includes(result.session))
  assert.ok(rememberedSessions(root).includes(result.session))
  assert.equal(api.current(), true)
  await api.close()
})

test('remembered conversations are stored per project directory', () => {
  const other = join(temp, 'other')
  mkdirSync(other)
  rememberSession(root, 'root-chat')
  rememberSession(other, 'other-chat')
  assert.ok(rememberedSessions(root).includes('root-chat'))
  assert.ok(!rememberedSessions(root).includes('other-chat'))
  assert.deepEqual(rememberedSessions(other), ['other-chat'])
})

test('DSH 0.4 checks the environment before creating, sharing and continuing a session', async () => {
  ctl('init')
  ctl('on', root)
  const grant = loadGrant().grant
  grant.agent = { routes: [route.provider + '/' + route.model], preset: '', writable: false }
  writeFileSync(grantFile, JSON.stringify(grant))
  const workspace = { defaultEnvironmentId: 'current', attachSession: async () => {} }
  const resources = [{ kind: 'dir', path: root }]
  const registry = {
    create: async () => workspace,
    resolveBySession: () => workspace,
    environments: {
      mainDirectory: () => root,
      get: id => id === 'current' ? { resources } : undefined,
    },
  }
  let calls = 0
  const state = { meta: { registered: true, error: false }, value: null }
  const ctx = {
    ...dsh,
    workspaceRegistry: registry,
    agents: {
      ...dsh.agents,
      async create(opts) {
        assert.equal(opts.meta.cwd, root)
        const handle = await dsh.agents.create(opts)
        handle.agent.session.readonlyView = () => ({ getState: () => state })
        handle.agent.followup = () => calls++
        return handle
      },
    },
  }
  const conversations = new Conversations(ctx, grant)
  const submit = session => conversations.dispatch('agent', { prompt: 'test', session }, AbortSignal.timeout(5000))
  const first = await submit()
  state.value = { id: 'current' }
  await submit(first.session)
  assert.equal(calls, 2)

  resources.push({ kind: 'dir', path: '/other' })
  await assert.rejects(submit(), /workspace_mismatch/)
  await assert.rejects(submit(first.session), /session_not_shared/)
  assert.throws(() => conversations.addSession(first.session), /session_unavailable/)
  resources.pop()

  state.value = { id: 'previous' }
  await assert.rejects(submit(first.session), /session_not_shared/)
  state.value = { id: 'current' }
  state.meta.error = true
  await assert.rejects(submit(first.session), /session_not_shared/)
  state.meta.error = false
  workspace.defaultEnvironmentId = 'missing'
  await assert.rejects(submit(), /workspace_mismatch/)
  assert.equal(calls, 2)
  conversations.stop()
})

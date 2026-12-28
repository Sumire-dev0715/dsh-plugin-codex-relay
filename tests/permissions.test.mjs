import test from 'node:test'
import assert from 'node:assert/strict'
import { maintenance } from '../dist/harness.js'
import { eligible } from '../dist/conversations.js'
import { matchesWorkspace } from '../dist/workspace.js'
import { permissions } from '../dist/config.js'

test('session ceiling and maintenance preset checks apply to each call', async () => {
  let current, killed
  const agent = {
    id: 'test', session: {header: {cwd: '/project'}},
    runMaintenance: (work) => work(new AbortController().signal),
  }
  const ctx = {
    workspaceRegistry: {},
    agents: { create: async () => ({agent, dispose: async () => {}}), withInitiator: (_, work) => work() },
    agentPresets: {resolve: async () => ({id: 'default'})},
    permissionPresets: {
      set: (_, mode) => { current = mode },
      current: () => current,
      resolve: sandbox => ({sandbox, approval: sandbox === 'danger-full-access' ? 'never' : 'ask'}),
    },
    get: () => ({kill: id => { killed = id }}),
    tools: {execute: async () => ({results: [{result: {value: {kind: 'promoted', jobId: 'job'}}}]})},
  }
  for (const limit of permissions) {
    for (const mode of [...permissions, 'auto', 'custom']) {
      current = mode
      assert.equal(eligible(ctx, agent, '/project', limit), permissions.slice(0, permissions.indexOf(limit)+1).includes(mode))
    }
    const runner = maintenance(ctx, '/project', limit)
    const run = () => runner.run('bash', {}, new AbortController().signal)
    killed = undefined
    await assert.rejects(run(), /command_outcome_unknown/)
    assert.equal(killed, 'job')
    assert.equal(current, limit)
    current = 'auto'
    await assert.rejects(run(), /session_policy_mismatch/)
    await runner.close()
  }
})

test('workspace checks require exactly the granted directory on either host', () => {
  const root = '/project'
  assert.equal(matchesWorkspace({}, { path: root }, root), true)
  assert.equal(matchesWorkspace({}, { path: '/other' }, root), false)
  const workspace = { path: root, defaultEnvironmentId: 'env' }
  assert.equal(matchesWorkspace({}, workspace, root), false)
  const registry = {
    environments: {
      get: () => ({ resources: [{ kind: 'dir', path: root }] }),
      mainDirectory: () => '/other',
    },
  }
  assert.equal(matchesWorkspace(registry, workspace, root), false)
  assert.equal(matchesWorkspace(registry, { path: root }, root), false)
})

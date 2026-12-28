// DSH 0.3 stores a path on the workspace. In 0.4, the workspace names a
// mutable environment and a session can keep following a previously saved one.
type Workspace = {
  path?: string
  defaultEnvironmentId?: string
  attachSession(id: string): Promise<unknown>
}
export interface Registry {
  create(path: string): Promise<Workspace>
  resolveBySession?(id: string): Workspace | undefined
  environments?: {
    get(id: string): { resources: readonly { kind: string; path: string }[] } | undefined
    mainDirectory(id: string): string
  }
}
export interface SessionEnvironment {
  readonlyView?(): {
    getState(key: 'environment'): {
      meta: { registered: boolean; error: boolean }
      value: { id: string } | null
    } | undefined
  }
}

export function matchesWorkspace(registry: Registry, workspace: Workspace, root: string) {
  const { environments } = registry
  const id = workspace.defaultEnvironmentId
  if (!environments) return id === undefined && workspace.path === root
  if (!id) return false
  const resources = environments.get(id)?.resources
  return (
    resources?.length === 1 &&
    resources[0].kind === 'dir' &&
    resources[0].path === root &&
    environments.mainDirectory(id) === root
  )
}

export function matchesSessionWorkspace(
  registry: Registry,
  agent: { id: string; session: SessionEnvironment },
  root: string,
) {
  const workspace = registry.resolveBySession?.(agent.id)
  if (!registry.environments) return !workspace || matchesWorkspace(registry, workspace, root)
  if (!workspace || !matchesWorkspace(registry, workspace, root)) return false

  // Before its first turn a session inherits the workspace's environment.
  const state = agent.session.readonlyView?.().getState('environment')
  if (!state?.meta.registered || state.meta.error) return false
  return state.value === null || state.value.id === workspace.defaultEnvironmentId
}

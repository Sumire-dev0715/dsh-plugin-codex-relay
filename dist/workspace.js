export function matchesWorkspace(registry, workspace, root) {
    const { environments } = registry;
    const id = workspace.defaultEnvironmentId;
    if (!environments)
        return id === undefined && workspace.path === root;
    if (!id)
        return false;
    const resources = environments.get(id)?.resources;
    return (resources?.length === 1 &&
        resources[0].kind === 'dir' &&
        resources[0].path === root &&
        environments.mainDirectory(id) === root);
}
export function matchesSessionWorkspace(registry, agent, root) {
    const workspace = registry.resolveBySession?.(agent.id);
    if (!registry.environments)
        return !workspace || matchesWorkspace(registry, workspace, root);
    if (!workspace || !matchesWorkspace(registry, workspace, root))
        return false;
    // Before its first turn a session inherits the workspace's environment.
    const state = agent.session.readonlyView?.().getState('environment');
    if (!state?.meta.registered || state.meta.error)
        return false;
    return state.value === null || state.value.id === workspace.defaultEnvironmentId;
}

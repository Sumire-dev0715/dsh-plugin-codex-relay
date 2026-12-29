import { loadGrant, port, type GrantSession } from './config.js'
import { Conversations, type Dsh } from './conversations.js'
import { mountPanel } from './panel.js'
import { maintenance } from './harness.js'
import { mountDot } from './dot/index.js'
import { service } from './server.js'

export const name = 'codex-relay'
export const inject = [
  'agents',
  'agentPresets',
  'tools',
  'webServer',
  'permissionPresets',
  'sessionTitle',
  'workspaceRegistry',
  'llm',
]
export function apply(ctx: Dsh) {
  ctx.effect(() => {
    const session: GrantSession = {}
    let disposed = false
    let running: ReturnType<typeof service> | undefined
    let closing: Promise<void> | undefined
    let retry = 0
    const dot = mountDot(ctx, () =>
      running?.server.listening && running.current() ? { ...running.scope } : undefined,
    )
    function stop() {
      const old = running
      running = undefined
      if (old)
        closing = old
          .close()
          .catch(() => console.warn('[remote-tools] close failed'))
          .finally(() => {
            closing = undefined
          })
    }
    function refresh() {
      if (disposed) return
      if (running && !running.current()) stop()
      if (running || closing || Date.now() < retry) return
      let auth
      try {
        auth = loadGrant(session)
        if (auth.grant.until !== null) session.id = undefined
      } catch {
        session.id = undefined
        return
      }
      let instance: ReturnType<typeof service>
      try {
        instance = service(
          auth,
          maintenance(ctx, auth.grant.root, auth.grant.permission ?? (auth.grant.write ? 'workspace-write' : 'read-only')),
          auth.grant.agent ? new Conversations(ctx, auth.grant, session) : undefined,
          dot.sink,
          session,
        )
      } catch (e) {
        console.warn('[remote-tools] start failed', (e as Error)?.name ?? 'failed')
        retry = Date.now() + 30000
        return
      }
      running = instance
      instance.server.on('error', (err: NodeJS.ErrnoException) => {
        console.warn('[remote-tools] listener unavailable', err.code)
        retry = Date.now() + 30000
        if (running === instance) stop()
      })
      instance.server.listen(port, '127.0.0.1')
    }
    const detach = mountPanel(
      ctx,
      () => Boolean(running?.server.listening && running.current()),
      refresh,
      () => (running?.current() ? running.conversations : undefined),
      () => (running?.current() ? running.commands : undefined),
      session,
    )
    const timer = setInterval(refresh, 1000)
    timer.unref()
    return async () => {
      disposed = true
      session.id = undefined
      dot.close()
      detach()
      clearInterval(timer)
      stop()
      await closing
    }
  })
}

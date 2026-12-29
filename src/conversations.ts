import { randomUUID } from 'node:crypto'
import {
  check,
  agentPermission,
  permissions,
  type Permission,
  loadGrant,
  Problem,
  saveGrant,
  sessionIdsOf,
  setSessions,
  type Grant,
  type GrantSession,
} from './config.js'
import { matches, type Session, type Host } from './harness.js'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { matchesSessionWorkspace, matchesWorkspace, type Registry, type SessionEnvironment } from './workspace.js'
import { replaceRemembered } from './session-store.js'

type Route = { provider: string; model: string }
type Event = {
  type: string
  data: { reason?: { kind?: string }; message?: { content?: Array<{ type: string; text?: string }> } }
}
interface Live {
  id: string
  session: Session & SessionEnvironment
  status: string
  model: { current(): Route | undefined }
  followup(message: object): unknown
  ctx: { on(name: 'session/event', listener: (session: Session, event: Event) => void): () => void }
  cancel(reason: { kind: 'user' }, flags: { keepInbox: true }): void
  whenIdle(): Promise<void>
}
type Handle = { agent: Live; dispose(): Promise<void> }
export type Dsh = Host & {
  webServer: {
    register(route: {
      kind: 'exact'
      auth: 'required'
      path: string
      handler: (
        req: IncomingMessage,
        res: ServerResponse,
        peer?: { principal: { kind: string } },
      ) => Promise<void>
    }): () => void
  }
  agents: {
    get(id: string): Live | undefined
    list(): Live[]
    create(opts: {
      sessionId: string
      meta: { cwd: string; agentPreset: string }
      agentOptions: Route
      setup: (ctx: unknown) => Promise<void>
    }): Promise<Handle>
  }
  llm: { listProviders(): { id: string }[]; listModels(id: string): Promise<{ id: string }[]> }
  agentPresets: {
    resolve(id?: string): Promise<{ id: string }>
    list(): Promise<{ id: string; broken?: unknown }[]>
  }
  workspaceRegistry: Registry
  sessionTitle: {
    get(s: Session): { title?: string } | undefined
    rename(s: Session, title: string): unknown
  }
}
function route(agent: Live) {
  const r = agent.model.current()
  return r ? r.provider + '/' + r.model : ''
}
export function eligible(ctx: Dsh, agent: Live, root: string, limit: Permission) {
  if (
    agent.session.header.cwd !== root ||
    agent.session.header.origin === 'subagent' ||
    agent.id.startsWith('remote-') ||
    !matchesSessionWorkspace(ctx.workspaceRegistry, agent, root)
  )
    return false
  const perm = ctx.permissionPresets.current(agent.session)
  const mode = permissions.find((p) => p === perm)
  return !!mode && permissions.indexOf(mode) <= permissions.indexOf(limit) && matches(ctx, agent.session, mode)
}
export function localSessions(ctx: Dsh, root: string, limit: Permission) {
  return ctx.agents
    .list()
    .filter((a) => eligible(ctx, a, root, limit))
    .map((a) => ({
      id: a.id,
      title: ctx.sessionTitle.get(a.session)?.title || a.id,
      model: route(a),
      status: a.status,
    }))
}
type Job = { id: string; session: string; model: string; status: string; answer?: string }
export class Conversations {
  private sessions = new Map<string, Live>()
  private jobs = new Map<string, Job>()
  private busy?: { agent: Live; end: () => void }
  private stopped = false
  private readonly policy
  constructor(
    private ctx: Dsh,
    private g: Grant,
    private grantSession?: GrantSession,
  ) {
    check(g.agent, 'agent_disabled', 403)
    this.policy = g.agent
    this.syncSessions()
    replaceRemembered(g.root, sessionIdsOf(this.policy))
  }
  private persistSessions(ids: string[]) {
    check(!this.stopped && loadGrant(this.grantSession).grant.id === this.g.id, 'disabled', 403)
    setSessions(this.g, ids)
    saveGrant(this.g)
    replaceRemembered(this.g.root, sessionIdsOf(this.policy))
  }
  private syncSessions() {
    const authorized = new Set(sessionIdsOf(this.policy))
    for (const id of authorized) {
      if (this.sessions.has(id)) continue
      const a = this.ctx.agents.get(id)
      if (a && this.allowed(a)) this.sessions.set(id, a)
    }
    for (const [id, a] of this.sessions)
      if (!authorized.has(id) || !this.allowed(a)) this.sessions.delete(id)
  }
  addSession(id: string) {
    const a = this.ctx.agents.get(id)
    check(a && this.allowed(a), 'session_unavailable', 409)
    const ids = sessionIdsOf(this.policy)
    if (!ids.includes(id) || this.policy.existing) this.persistSessions([...ids, id])
    this.sessions.set(id, a)
  }
  removeSession(id: string) {
    const ids = sessionIdsOf(this.policy)
    if (ids.includes(id) || this.policy.existing === id)
      this.persistSessions(ids.filter((x) => x !== id))
    this.sessions.delete(id)
  }
  private allowed(a: Live) {
    return (
      this.ctx.agents.get(a.id) === a &&
      eligible(this.ctx, a, this.g.root, agentPermission(this.g)) &&
      this.policy.routes.includes(route(a))
    )
  }
  private async create(model: string) {
    const ctx = this.ctx,
      split = model.indexOf('/')
    const choice = { provider: model.slice(0, split), model: model.slice(split + 1) }
    check(
      ctx.llm.listProviders().some((p) => p.id === choice.provider),
      'provider_unavailable',
      422,
    )
    const preset = await ctx.agentPresets.resolve(this.policy.preset || undefined)
    const workspace = await ctx.workspaceRegistry.create(this.g.root)
    check(matchesWorkspace(ctx.workspaceRegistry, workspace, this.g.root), 'workspace_mismatch', 403)
    const id = 'insp-' + randomUUID()
    const handle = await ctx.agents.create({
      sessionId: id,
      meta: { cwd: this.g.root, agentPreset: preset.id },
      agentOptions: choice,
      setup: async (child: unknown) => {
        await ctx.agentPresets.mount(child, preset.id)
      },
    })
    try {
      const a = handle.agent
      ctx.permissionPresets.set(a.session, agentPermission(this.g))
      check(
        a.session.header.cwd === this.g.root &&
          matches(ctx, a.session, agentPermission(this.g)) &&
          route(a) === model,
        'session_policy_mismatch',
        403,
      )
      ctx.sessionTitle.rename(a.session, 'Codex · ' + choice.model + ' · ' + id.slice(5, 11))
      await workspace.attachSession(id)
      check(this.allowed(a), 'session_policy_mismatch', 403)
      this.sessions.set(id, a)
      const ids = sessionIdsOf(this.policy)
      if (!ids.includes(id)) this.persistSessions([...ids, id])
      return a
    } catch (e) {
      this.sessions.delete(id)
      await handle.dispose()
      throw e
    }
  }
  async dispatch(op: string, b: Record<string, unknown>, signal: AbortSignal) {
    if (op === 'agents') {
      check(!Object.keys(b).length)
      this.syncSessions()
      return {
        models: this.policy.routes,
        preset: this.policy.preset || 'default',
        sessions: [...this.sessions.values()]
          .filter((a) => this.allowed(a))
          .map((a) => ({ session: a.id, model: route(a), status: a.status })),
        jobs: [...this.jobs.values()].map(({ id, session, status }) => ({ id, session, status })),
      }
    }
    if (op === 'result') {
      check(Object.keys(b).length === 1 && typeof b.id === 'string')
      const job = this.jobs.get(b.id)
      check(job, 'unknown_job', 404)
      return job
    }
    check(
      op === 'agent' && Object.keys(b).every((k) => ['prompt', 'session', 'model'].includes(k)),
      'unexpected_field',
    )
    check(typeof b.prompt === 'string' && b.prompt.trim() && b.prompt.length <= 8000, 'invalid_prompt')
    check(
      b.session === undefined || (typeof b.session === 'string' && b.session.length > 0),
      'invalid_session',
    )
    check(!this.busy, 'agent_busy', 409)
    if (typeof b.session === 'string') this.syncSessions()
    const prior = typeof b.session === 'string' ? this.sessions.get(b.session) : undefined
    if (b.session !== undefined) check(prior && this.allowed(prior), 'session_not_shared', 403)
    const model = b.model === undefined ? (prior ? route(prior) : this.policy.routes[0]) : b.model
    check(typeof model === 'string' && this.policy.routes.includes(model), 'model_not_allowed', 403)
    signal.throwIfAborted()
    check(!this.stopped && loadGrant(this.grantSession).grant.id === this.g.id, 'disabled', 403)
    const a = prior ?? (await this.create(model))
    check(this.allowed(a) && route(a) === model, 'existing_session_model_locked', 409)
    check(a.status === 'idle', 'session_busy', 409)
    signal.throwIfAborted()
    check(!this.stopped && loadGrant(this.grantSession).grant.id === this.g.id, 'disabled', 403)
    const job: Job = { id: randomUUID(), session: a.id, model, status: 'running' }
    this.jobs.set(job.id, job)
    // Observe only this turn, never replay history or expose tool traces.
    let started = false,
      answer = ''
    const end = () => {
      off()
      if (this.busy?.end === end) this.busy = undefined
    }
    const off = a.ctx.on('session/event', (session, event) => {
      if (session !== a.session) return
      if (event.type === 'turn/start') {
        started = true
        return
      }
      if (!started) return
      if (event.type === 'assistant/message') {
        const text =
          event.data.message?.content
            ?.filter((p) => p.type === 'text')
            .map((p) => p.text)
            .join('') ?? ''
        if (text) answer = text.slice(0, 32000)
      }
      if (event.type === 'turn/end') {
        job.status = event.data.reason?.kind === 'completed' ? 'completed' : 'failed'
        if (job.status === 'completed') job.answer = answer
        end()
      }
    })
    this.busy = { agent: a, end }
    try {
      a.followup({
        id: randomUUID(),
        role: 'user',
        source: { kind: 'user' },
        content: [{ type: 'text', text: '[Codex · 远程委派] ' + b.prompt }],
      })
      const settle = () => {
        if (this.busy?.end === end) {
          job.status = 'failed'
          end()
        }
      }
      void a.whenIdle().then(settle, settle)
    } catch {
      end()
      job.status = 'failed'
      throw new Problem(422, 'agent_submit_failed')
    }
    return { id: job.id, session: a.id, model, status: job.status }
  }
  stop() {
    this.stopped = true
    const busy = this.busy
    if (busy) {
      busy.end()
      try {
        busy.agent.cancel({ kind: 'user' }, { keepInbox: true })
      } catch {
        /* Host may already be disposing. */
      }
    }
    this.jobs.clear()
    this.sessions.clear()
  }
}

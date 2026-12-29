import { createHash, randomUUID } from 'node:crypto'
import { check, Problem, type Grant } from './config.js'
import type { Runner } from './harness.js'

const foregroundMs = 5000
const maxDuration = 8 * 3600000
const maxLog = 64 * 1024
const maxResults = 16
const maxRequests = 512

type CommandResult = {
  exitCode: number | null
  signal: string | null
  stdout?: { text: string; truncated: boolean }
  stderr?: { text: string; truncated: boolean }
}

class Command {
  readonly id = randomUUID()
  readonly startedAt = Date.now()
  readonly controller = new AbortController()
  status: 'running' | 'stopping' | 'completed' | 'cancelled' | 'failed' | 'timed_out' = 'running'
  finishedAt?: number
  result?: CommandResult
  error?: Problem
  private log = ''
  private next = 0
  private lossy = false

  constructor(readonly requestId?: string) {}

  summary() {
    return {
      id: this.id, requestId: this.requestId, status: this.status,
      startedAt: this.startedAt, finishedAt: this.finishedAt,
      exitCode: this.result?.exitCode, signal: this.result?.signal, error: this.error?.message,
    }
  }

  append(text: string, lossy: boolean) {
    this.next += text.length
    this.log = (this.log + text).slice(-maxLog)
    // A tail cut must not leave half of a UTF-16 surrogate pair.
    if (/^[\uDC00-\uDFFF]/.test(this.log)) this.log = this.log.slice(1)
    this.lossy ||= lossy
  }

  read(cursor: unknown = 0) {
    check(typeof cursor === 'number' && Number.isSafeInteger(cursor) && cursor >= 0 && cursor <= this.next, 'invalid_cursor')
    const head = this.next - this.log.length
    return {
      ...this.summary(), log: this.log.slice(Math.max(0, cursor - head)),
      next: this.next, truncated: this.lossy || cursor < head,
    }
  }

  stop(reason: 'cancelled' | 'timed_out') {
    if (this.status !== 'running') return
    this.status = 'stopping'
    this.controller.abort(reason)
  }
}

// One per grant. The lifetime of a command is independent of its HTTP waiter.
export class Commands {
  private readonly recent = new Map<string, Command>()
  private readonly requests = new Map<string, { id: string; hash: string }>()
  private running?: { job: Command; done: Promise<void> }

  constructor(private readonly grant: Grant, private readonly runner: Runner) {}

  active() {
    return this.running?.job.summary()
  }

  list() {
    return Array.from(this.recent.values(), (job) => job.summary()).reverse()
  }

  private find(id: unknown) {
    const job = typeof id === 'string' && this.recent.get(id)
    check(job, 'command_not_found', 404)
    return job
  }

  poll(id: unknown, cursor?: unknown) {
    return this.find(id).read(cursor)
  }

  cancel(id: unknown) {
    const job = this.find(id)
    job.stop('cancelled')
    return job.summary()
  }

  async start({ command, requestId, timeoutMs = maxDuration }: Record<string, unknown>) {
    check(this.grant.permission, 'reauthorize_for_bash', 403)
    check(
      typeof command === 'string' && command.trim() && !command.includes('\0') && command.length <= 32768,
      'invalid_command',
    )
    check(
      typeof timeoutMs === 'number' && Number.isInteger(timeoutMs) && timeoutMs >= 100 && timeoutMs <= maxDuration,
      'invalid_timeout',
    )
    check(requestId === undefined || (typeof requestId === 'string' && /^[\w-]{1,80}$/.test(requestId)), 'invalid_request_id')
    const remaining = this.grant.until === null ? maxDuration : this.grant.until - Date.now()
    check(remaining > 0, 'expired', 403)

    // Keep small replay receipts longer than the output. Never re-run a known
    // command just because its log has already been evicted.
    const hash = requestId ? createHash('sha256').update(JSON.stringify([command, timeoutMs])).digest('hex') : ''
    const prior = requestId ? this.requests.get(requestId) : undefined
    if (prior) {
      check(prior.hash === hash, 'request_conflict', 409)
      const saved = this.recent.get(prior.id)
      check(saved, 'command_result_expired', 410)
      return this.response(saved)
    }
    check(!this.running, 'command_busy', 409)
    const job = new Command(requestId)
    if (requestId) {
      if (this.requests.size >= maxRequests) this.requests.delete(this.requests.keys().next().value!)
      this.requests.set(requestId, { id: job.id, hash })
    }
    if (this.recent.size >= maxResults) this.recent.delete(this.recent.keys().next().value!)
    this.recent.set(job.id, job)
    const done = this.execute(job, command, Math.min(remaining, timeoutMs))
    this.running = { job, done }
    void done.then(() => { this.running = undefined })

    let timer: NodeJS.Timeout | undefined
    try {
      const yieldToClient = new Promise<void>((resolve) => { timer = setTimeout(resolve, foregroundMs) })
      await Promise.race([done, yieldToClient])
      return this.response(job)
    } finally {
      clearTimeout(timer)
    }
  }

  private response(job: Command) {
    if (job.error) throw job.error
    return { ...job.summary(), ...job.result }
  }

  private async execute(job: Command, command: string, duration: number) {
    const timer = setTimeout(() => job.stop('timed_out'), duration)
    const { signal } = job.controller
    try {
      const result: CommandResult = await this.runner.run('bash', {
        command, description: 'Run authorized remote session command', timeoutMs: foregroundMs,
      }, signal, (text, lossy) => job.append(text, lossy))
      signal.throwIfAborted()
      for (const stream of [result.stdout, result.stderr]) {
        if (stream) job.append(stream.text, stream.truncated)
      }
      job.result = result
      job.status = 'completed'
    } catch (error) {
      job.status = signal.aborted ? signal.reason : 'failed'
      if (job.status === 'cancelled') return
      job.error = !signal.aborted && error instanceof Problem
        ? error
        : new Problem(504, 'command_outcome_unknown')
    } finally {
      clearTimeout(timer)
      job.finishedAt = Date.now()
    }
  }

  async close() {
    this.running?.job.stop('cancelled')
    await this.running?.done
    this.recent.clear()
    this.requests.clear()
  }
}

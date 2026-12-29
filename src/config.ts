import { homedir } from 'node:os'
import { join, isAbsolute, relative } from 'node:path'
import { randomUUID } from 'node:crypto'
import {
  lstatSync,
  readFileSync,
  realpathSync,
  existsSync,
  renameSync,
  writeFileSync,
} from 'node:fs'

export const home = join(homedir(), '.config', 'dsh-remote-tools')
export const grantFile = join(home, 'grant.json')
export const keyFile = join(home, 'access.key')
export const port = 18765
// Reject access if the approved directory is later replaced.
export function identity(dir: string) {
  const s = lstatSync(dir, { bigint: true })
  return [s.dev, s.ino].join(':')
}
export const permissions = ['read-only', 'workspace-write', 'danger-full-access'] as const
export type Permission = (typeof permissions)[number]
export function permission(value: unknown): Permission {
  const match = permissions.find((p) => p === value)
  check(match, 'invalid_permission')
  return match
}
export function agentPermission(g: Grant): Permission {
  return g.permission ?? (g.agent?.writable ? 'workspace-write' : 'read-only')
}
export type Grant = {
  /** Absent for legacy grants, which never enable bash. */
  permission?: Permission
  id: string
  root: string
  identity: string
  /** null is valid only for the instance that approved this grant. */
  until: number | null
  write: boolean
  agent?: {
    routes: string[]
    preset: string
    /** Authorized conversations; Codex-created sessions are appended at runtime. */
    sessions?: string[]
    /** Legacy single-conversation field accepted for older active grants. */
    existing?: string
    writable: boolean
  }
  site?: number
  chromium?: string
}
export function sessionIdsOf(agent: Grant['agent'] | undefined) {
  if (!agent) return []
  const ids = [...(agent.sessions ?? [])]
  if (agent.existing && !ids.includes(agent.existing)) ids.push(agent.existing)
  return [...new Set(ids)]
}
export function setSessions(g: Grant, ids: string[]) {
  if (!g.agent) return
  delete g.agent.existing
  const next = [...new Set(ids)]
  if (next.length) g.agent.sessions = next
  else delete g.agent.sessions
}
export class Problem extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}
export function check(ok: unknown, msg = 'bad_request', code = 400): asserts ok {
  if (!ok) throw new Problem(code, msg)
}
export function validate(g: Grant, liveId?: string) {
  check(g && typeof g.id === 'string' && /^[a-f0-9-]{36}$/.test(g.id), 'invalid_grant')
  if (g.until === null) check(liveId === g.id, 'session_ended', 403)
  else check(
    Number.isSafeInteger(g.until) && g.until > Date.now() && g.until <= Date.now() + 8 * 3600000,
    'expired',
    403,
  )
  check(
    typeof g.write === 'boolean' &&
      isAbsolute(g.root) &&
      realpathSync(g.root) === g.root &&
      lstatSync(g.root).isDirectory() &&
      g.root.split('/').filter(Boolean).length >= 2,
    'choose_project_directory',
  )
  for (const dir of [homedir(), home]) {
    check(
      relative(g.root, dir) === '..' || relative(g.root, dir).startsWith('../'),
      'project_must_not_include_home_or_config',
    )
  }
  check(
    !g.root.startsWith(home + '/') &&
      !/^\/(?:etc|root|usr|var|run|proc|dev|sys|boot|bin|lib|sbin)(?:\/|$)/.test(g.root) &&
      !/^\/mnt\/[a-z]$/i.test(g.root),
    'unsafe_root',
  )
  const rel = relative(homedir(), g.root)
  check(!rel.startsWith('.') || rel.startsWith('../'), 'private_home_folder')
  check(identity(g.root) === g.identity, 'project_directory_replaced')
  check(
    !existsSync(join(g.root, 'dist', 'ctl.js')) || !existsSync(join(g.root, 'cordis.patch.yml')),
    'choose_another_project',
  )
  if (g.permission !== undefined)
    check(g.write === (permission(g.permission) !== 'read-only'), 'permission_mismatch')
  if (g.agent) {
    const a = g.agent
    check(
      Array.isArray(a.routes) &&
        a.routes.length >= 1 &&
        a.routes.length <= 12 &&
        a.routes.every(
          (v) => typeof v === 'string' && /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_./:-]+$/.test(v) && v.length <= 180,
        ),
      'bad_models',
    )
    check(
      typeof a.preset === 'string' &&
        a.preset.length <= 120 &&
        typeof a.writable === 'boolean' &&
        (!a.writable || g.write) && (g.permission === undefined || a.writable === g.write) &&
        (!a.existing || (typeof a.existing === 'string' && a.existing.length <= 200)) &&
        (a.sessions === undefined ||
          (Array.isArray(a.sessions) &&
            a.sessions.every((v) => typeof v === 'string' && v.length > 0 && v.length <= 200))),
      'bad_agent_settings',
    )
  }
  if (g.site !== undefined) {
    check(
      Number.isInteger(g.site) && g.site >= 1024 && g.site <= 65535 && ![port, 3080, 9222].includes(g.site),
      'invalid_site_port',
    )
    check(g.chromium && isAbsolute(g.chromium), 'invalid_chromium')
  }
  return g
}
function secureRead(path: string) {
  const s = lstatSync(path)
  check(
    s.isFile() && s.nlink === 1 && !(s.mode & 0o077) && s.uid === process.getuid?.(),
    'unsafe_permissions',
  )
  return readFileSync(path, 'utf8').trim()
}
// Each DSH plugin activation owns one of these. Never recover its ID from disk.
export type GrantSession = { id?: string }

export function loadGrant(session?: GrantSession) {
  const dir = lstatSync(home)
  check(dir.isDirectory() && !(dir.mode & 0o077) && dir.uid === process.getuid?.(), 'unsafe_config')
  const grant = validate(JSON.parse(secureRead(grantFile)), session?.id)
  return { grant, key: loadKey() }
}
export function loadKey() {
  const key = secureRead(keyFile)
  check(/^[A-Za-z0-9_-]{43}$/.test(key), 'bad_key')
  return key
}
export function saveGrant(g: Grant) {
  const tmp = grantFile + '.' + randomUUID()
  writeFileSync(tmp, JSON.stringify(g), { flag: 'wx', mode: 0o600 })
  renameSync(tmp, grantFile)
}

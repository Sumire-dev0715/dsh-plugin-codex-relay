import { Guide } from './guide'
declare const RELAY_VERSION: string
import * as React from 'react'
const css = `
.insp-panel{font-size:14px;line-height:1.55;max-width:760px;margin:auto;padding:0 0 24px;overflow-wrap:anywhere;color:inherit;--line:color-mix(in srgb,currentColor 14%,transparent);--fill:color-mix(in srgb,currentColor 4%,transparent)}
.insp-panel *{box-sizing:border-box}
.insp-panel header,.insp-panel .row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.insp-panel header{justify-content:space-between}
.insp-panel h2,.insp-panel h3{margin:0;font-weight:600}
.insp-panel h2{font-size:20px}.insp-panel h3{font-size:15px}
.insp-panel small{opacity:.75;font-size:12px;overflow-wrap:anywhere;display:block}
.insp-panel section{grid-template-columns:minmax(0,1fr);border:1px solid var(--line);padding:16px;border-radius:14px;margin-top:14px;display:grid;gap:12px}
.insp-panel input:not([type=checkbox]),.insp-panel select,.insp-panel textarea,.insp-panel button{color:inherit;font:inherit;border:1px solid var(--line);border-radius:8px;padding:7px 10px;background:var(--fill);width:100%;min-width:0}
.insp-panel option{color:CanvasText;background:Canvas}
.insp-panel .row>label:not(.tick){flex:1;min-width:125px}
.insp-panel button{width:auto;cursor:pointer}.insp-panel button:hover{border-color:currentColor}
.insp-panel .path-field{position:relative;display:flex;align-items:center}
.insp-panel .path-field input{padding-right:44px}
.insp-panel .path-field button{position:absolute;right:4px;top:50%;transform:translateY(-50%);display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;padding:0;border-color:transparent;border-radius:6px;background:transparent;opacity:.8}
.insp-panel .path-field button:hover{background:var(--fill);border-color:var(--line);opacity:1}
.insp-panel .primary{background:#2463d4;color:white;border-color:transparent}
.insp-panel .stop{color:#d44747}
.insp-panel .command-log{white-space:pre-wrap;overflow-wrap:anywhere;margin:0;max-height:240px;overflow:auto;background:var(--fill);padding:12px;border-radius:8px;font:13px/1.55 monospace}
.insp-panel .tick{display:inline-flex;align-items:center;gap:6px;cursor:pointer}
.insp-panel .tick input{appearance:auto;accent-color:#2463d4;width:16px;height:16px}
.insp-panel footer{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:14px 0;overflow-wrap:anywhere}
.insp-panel button:disabled{opacity:.45;cursor:default}
.insp-panel .flag{border-radius:50px;background:var(--fill);font-size:13px;padding:4px 12px}
.insp-panel .live{background:#167553;color:white}
.insp-panel summary{cursor:pointer}
.insp-panel .model-list{display:grid;gap:8px}
.insp-panel .model-row{display:flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:10px;padding:8px 10px;background:var(--fill);min-width:0}
.insp-panel .model-row .name{flex:1;min-width:0;overflow-wrap:anywhere;font-weight:500}
.insp-panel .session-list{display:grid;gap:8px}
.insp-panel .session-list.expanded{max-height:320px;overflow:auto}
.insp-panel .session-row{display:flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:10px;padding:8px 10px;background:var(--fill);min-width:0}
.insp-panel .session-row .meta{flex:1;min-width:0;display:grid;gap:1px}
.insp-panel .session-row .title{font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.insp-panel .session-row small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.insp-panel .badge{border-radius:50px;background:var(--line);font-size:12px;padding:2px 9px;white-space:nowrap}
.insp-panel .icon-btn{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;padding:0;border-color:transparent;border-radius:7px;background:transparent;opacity:.75}
.insp-panel .icon-btn:hover{border-color:var(--line);background:var(--fill);opacity:1}
.insp-panel .icon-btn.danger{color:#d44747}
.insp-panel .modal{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(0,0,0,.48)}
.insp-panel .modal-card{display:grid;gap:12px;width:min(520px,100%);max-height:min(80vh,640px);padding:18px;border:1px solid var(--line);border-radius:14px;background:Canvas;color:CanvasText;box-shadow:0 18px 60px rgba(0,0,0,.35)}
.insp-panel .modal-card header{padding:0}
.insp-panel .modal-card footer{padding:0}
.insp-panel .modal-list{display:grid;gap:8px;max-height:45vh;overflow:auto}
.insp-panel .choice{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;text-align:left;border-radius:10px}
.insp-panel .choice:disabled{opacity:.55}
.insp-panel .choice .choice-main{display:grid;gap:1px;min-width:0;text-align:left}
.insp-panel .choice .choice-title{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
`
const errors: Record<string, string> = {
  local_web_required: '请用本机 localhost 或 127.0.0.1 打开 DSH Web。',
  command_not_found: '这条命令已结束或授权已更换。',
  stale_grant: '授权已更换，请刷新面板。',
  bad_models: '模型请填写 供应商标识/模型标识。',
  check_chromium_path: '请核对 WSL 中 Chromium 的路径。',
  choose_project_directory: '请填写存在的 WSL 项目绝对路径。',
  provider_unavailable: '没有找到对应的供应商，请先在 DSH「模型」中配置，或修改供应商标识。',
  session_unavailable: '会话不可用。确认它已在本机加载、权限和模型都在允许范围内。',
  agent_disabled: '请先开启 Agent 委派授权。',
}
async function api(action: string, data: any = {}) {
  const r = await fetch('/insp-remote-tools/control', {
    method: 'POST',
    credentials: 'same-origin',
    redirect: 'error',
    headers: { 'X-Insp-Panel': '1', 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...data }),
  })
  const j = await r.json()
  if (!r.ok) throw Error(errors[j.error] ?? j.error ?? '操作失败')
  return j
}
const defaultModel = 'opencode-go/deepseek-v4.1-flash'
const sessionIdsOf = (agent: any): string[] =>
  Array.from(
    new Set([...(agent?.sessions ?? []), ...(agent?.existing ? [agent.existing] : [])]),
  )
type ActiveCommand = { id: string; status: string; startedAt: number }
function RunningCommand({ job, onStop, busy }: { job: ActiveCommand; onStop: () => void; busy: boolean }) {
  const [expanded, expand] = React.useState(false)
  const [log, show] = React.useState('')
  const seconds = Math.max(0, Math.floor((Date.now() - job.startedAt) / 1000))
  const elapsed = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
  const stopping = job.status === 'stopping'

  React.useEffect(() => {
    if (!expanded) return
    let live = true
    let cursor = 0
    let text = ''
    let cropped = false
    let timer: ReturnType<typeof setTimeout>
    async function refresh() {
      try {
        const page = await api('command-log', { id: job.id, cursor })
        if (!live) return
        cursor = page.next
        text += page.log
        cropped ||= page.truncated || text.length > 16384
        text = text.slice(-16384)
        show((cropped ? '… 仅显示最近输出\n' : '') + (text || '等待命令输出…'))
        if (page.finishedAt) return
      } catch {
        if (live) show('暂时无法读取日志。')
      }
      if (live) timer = setTimeout(refresh, 1500)
    }
    void refresh()
    return () => { live = false; clearTimeout(timer) }
  }, [expanded, job.id])

  return (
    <section aria-label="运行中任务">
      <header>
        <div>
          <h3>{stopping ? '正在停止' : '命令运行中'} · {elapsed}</h3>
          <small>任务 {job.id.slice(0, 8)}</small>
        </div>
        <div className="row">
          <button aria-expanded={expanded} onClick={() => expand(!expanded)}>
            {expanded ? '收起日志' : '查看日志'}
          </button>
          <button className="stop" disabled={busy || stopping} onClick={onStop}>停止命令</button>
        </div>
      </header>
      {expanded && <pre className="command-log" tabIndex={0}>{log}</pre>}
    </section>
  )
}

export function RemotePanel({ renderFactorySlot, picking, setPicking }: any) {
  const [state, set] = React.useState<any>(null),
    [busy, lock] = React.useState(false)
  const [adding, setAdding] = React.useState(false)
  const [addingSession, setAddingSession] = React.useState(false)
  const [modelLoading, setModelLoading] = React.useState(false)
  const [sessionQuery, setSessionQuery] = React.useState('')
  const [showAllSessions, setShowAllSessions] = React.useState(false)
  const sessionEdits = React.useRef(0)
  const [f, change] = React.useState<any>({
    root: '',
    minutes: 120,
    continuous: false,
    permission: 'read-only',
    chromium: '/usr/bin/chromium',
    site: '',
    agent: false,
    preset: '',
    routes: [defaultModel],
    sessions: [],
  })
  const labels: Record<string, string> = { 'read-only': '只读', 'workspace-write': '工作区修改', 'danger-full-access': '完全访问' }
  const a = state?.active
  const [message, say] = React.useState(''),
    [opts, options] = React.useState<any>({}),
    [models, modelList] = React.useState<string[]>([])
  const [provider, choose] = React.useState('opencode-go')
  const patch = (v: any) => change((old: any) => ({ ...old, ...v }))
  async function act(work: () => Promise<void>) {
    lock(true)
    say('')
    try {
      await work()
    } catch (e) {
      say('未完成 · ' + (e as Error).message)
    } finally {
      lock(false)
    }
  }
  async function catalog(root: string, permission: string) {
    const next = await api('options', { root, permission })
    options(next)
    return next
  }
  React.useEffect(() => {
    let live = true
    void act(async () => {
      const s = await api('state')
      if (!live) return
      set(s)
      const a = s.active ?? s.saved ?? {},
        d = a.agent ?? a.defaults ?? {}
      patch({
        root: a.root ?? '',
        minutes: s.saved?.minutes ?? 120,
        continuous: s.active?.until === null,
        permission: a.permission === 'workspace-write' ? a.permission : 'read-only',
        site: a.site ?? '',
        chromium: a.chromium ?? '/usr/bin/chromium',
        agent: !!a.agent,
        preset: d.preset ?? '',
        routes: d.routes?.length ? d.routes : [defaultModel],
        sessions: sessionIdsOf(a.agent),
      })
      const next = await catalog(a.root ?? '', a.permission ?? 'read-only')
      if (!s.active?.agent) patch({ sessions: next.savedSessions ?? [] })
    })
    const t = setInterval(() => {
      if (!document.hidden)
        api('state')
          .then((s) => {
            if (!live) return
            set(s)
            if (s.active?.agent)
              change((old: any) =>
                old.root === s.active.root
                  ? { ...old, sessions: sessionIdsOf(s.active.agent) }
                  : old,
              )
          })
          .catch(() => {
            if (live) say('本机连接中断，请刷新。')
          })
    }, 4000)
    return () => {
      live = false
      clearInterval(t)
    }
  }, [])
  React.useEffect(() => {
    if (!adding) return
    if (!provider) {
      modelList([])
      setModelLoading(false)
      return
    }
    let live = true
    setModelLoading(true)
    modelList([])
    api('models', { provider })
      .then((list) => {
        if (live) modelList(list)
      })
      .catch((e) => {
        if (live) say('未完成 · ' + (e as Error).message)
      })
      .finally(() => {
        if (live) setModelLoading(false)
      })
    return () => {
      live = false
    }
  }, [adding, provider])
  React.useEffect(() => {
    if (!adding && !addingSession) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setAdding(false)
        setAddingSession(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [adding, addingSession])
  const activeRoot = a?.agent ? a.root : ''
  React.useEffect(() => {
    if (!f.root) return
    if (activeRoot && activeRoot === f.root) {
      patch({ sessions: sessionIdsOf(a?.agent) })
      return
    }
    let live = true
    const edits = sessionEdits.current
    const timer = setTimeout(() => {
      api('options', { root: f.root, permission: f.permission })
        .then((next) => {
          if (!live || edits !== sessionEdits.current) return
          options(next)
          patch({ sessions: next.savedSessions ?? [] })
        })
        .catch(() => {})
    }, 400)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [f.root, activeRoot])
  const tick = (key: string, label: string, extra: any = {}) => (
    <label className="tick">
      <input
        type="checkbox"
        checked={!!f[key]}
        onChange={(e) => patch({ [key]: e.target.checked, ...extra })}
      />
      {label}
    </label>
  )
  const enable = () =>
    act(async () => {
      if (f.permission === 'danger-full-access' &&
          !window.confirm('允许所有持有插件密钥的客户端以当前系统用户的完整权限执行命令？这可能影响项目外的文件及 SSH 服务器。')) return
      const agent = f.agent
        ? {
            routes: Array.from(
              new Set(
                f.routes
                  .map((s: string) => s.trim())
                  .filter(Boolean),
              ),
            ),
            preset: f.preset,
            sessions: f.sessions,
          }
        : undefined
      set(
        await api('on', {
          root: f.root,
          permission: f.permission,
          ...(f.continuous ? { continuous: true } : { minutes: Number(f.minutes) }),
          site: f.site,
          chromium: f.chromium,
          agent,
        }),
      )
      say('已保存，监听状态稍后自动刷新。')
    })
  const openAddModel = () =>
    act(async () => {
      const next = await api('options', { root: f.root, permission: f.permission })
      options(next)
      if (!next.providers?.length) {
        say('本机尚未配置模型供应商。')
        return
      }
      if (!next.providers.includes(provider)) choose(next.providers[0])
      setAdding(true)
    })
  const openAddSession = () =>
    act(async () => {
      const live = a?.agent && f.root === a.root
      const next = await api('options', {
        root: live ? a.root : f.root,
        permission: live ? a.permission ?? 'read-only' : f.permission,
      })
      options(next)
      if (!live) patch({ sessions: next.savedSessions ?? [] })
      setSessionQuery('')
      setAddingSession(true)
    })
  const editSessions = (action: 'session-add' | 'session-remove', id: string) =>
    act(async () => {
      sessionEdits.current++
      const s = await api(action, { session: id, root: f.root, permission: f.permission })
      if (a?.agent && f.root === a.root) {
        set(s)
        patch({ sessions: sessionIdsOf(s.active?.agent) })
      } else if (action === 'session-add') {
        patch({ sessions: Array.from(new Set([...f.sessions, id])) })
      } else {
        patch({ sessions: f.sessions.filter((x: string) => x !== id) })
      }
    })
  const addSession = (id: string) => editSessions('session-add', id)
  const removeSession = (id: string) => editSessions('session-remove', id)
  const knownSessions = new Map<string, any>()
  for (const s of opts.sessions ?? []) knownSessions.set(s.id, s)
  for (const s of state?.conversations ?? []) knownSessions.set(s.id, s)
  const liveAgent = a?.agent && f.root === a.root ? a.agent : undefined
  const routeFilter: string[] = liveAgent?.routes ?? f.routes ?? []
  const query = sessionQuery.trim().toLowerCase()
  const candidates = (opts.sessions ?? []).filter((s: any) => {
    if (f.sessions?.includes(s.id)) return false
    if (routeFilter.length && !routeFilter.includes(s.model)) return false
    if (!query) return true
    return (s.title + ' ' + s.model + ' ' + s.id).toLowerCase().includes(query)
  })
  return (
    <div className="insp-panel">
      <style>{css}</style>
      <header>
        <h2>项目连接</h2>
        <span className={'flag ' + (state?.listening ? 'live' : '')}>
          {state?.listening ? '本机已监听' : a ? '等待监听' : '未授权'}
        </span>
      </header>
      <small>DSH Codex Relay · {RELAY_VERSION}　仅限已认证的私有连接</small>
      <Guide />
      {a && (
        <section>
          <div>
            <b style={{ overflowWrap: 'anywhere' }}>{a.root}</b>
            <small>
              {a.permission ? labels[a.permission] : '旧授权（命令关闭）'} · {a.until === null ? '持续授权 · 重启后失效' : new Date(a.until).toLocaleString() + ' 到期'} · Agent{' '}
              {a.agent ? '已启用' : '关闭'}
            </small>
          </div>
          {a.agent && (
            <small>
              默认模型　{a.agent.routes[0]}
            </small>
          )}
          <div>
            <button
              className="stop"
              disabled={busy}
              onClick={() =>
                act(async () => {
                  set(await api('off'))
                  patch({ agent: false, sessions: [], continuous: false, permission: 'read-only' })
                  say('已撤销授权。')
                })
              }
            >
              立即断开
            </button>
          </div>
        </section>
      )}
      {state?.command && (
        <RunningCommand
          key={state.command.id}
          job={state.command}
          busy={busy}
          onStop={() => act(async () => {
            set(await api('command-stop', { id: state.command.id }))
          })}
        />
      )}
      <section>
        <h3>项目授权</h3>
        <div>
          <label htmlFor="insp-remote-root">WSL 项目绝对路径</label>
          <div className="path-field">
            <input
              id="insp-remote-root"
              value={f.root}
              placeholder="/home/user/projects/demo"
              onChange={(e) => {
                patch({ root: e.target.value, sessions: [], continuous: false, permission: 'read-only' })
                options({ ...opts, sessions: [] })
              }}
            />
            <button
              type="button"
              title="选择文件夹"
              aria-label="选择文件夹"
              disabled={busy}
              onClick={() => setPicking(true)}
            >
              <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              </svg>
            </button>
          </div>
        </div>
        {renderFactorySlot?.('directory.browser', {
          open: picking,
          busy: false,
          onPicked: (path: string) => {
            setPicking(false)
            patch({ root: path, sessions: [], continuous: false, permission: 'read-only' })
            options({ ...opts, sessions: [] })
          },
          onCancel: () => setPicking(false),
          onError: (message: string) => {
            setPicking(false)
            say('未完成 · 无法选择文件夹：' + message)
          },
        })}
        <div>
          {tick('continuous', '持续授权')}
          <small>{f.continuous
            ? '不按时间到期。重启 DSH、重载插件或立即断开后失效。关闭面板不影响授权。'
            : '限时授权可设为 1–480 分钟。'}</small>
        </div>
        <div className="row">
          {!f.continuous && <label>
            有效期（分钟）
            <input
              type="number"
              min={1}
              max={480}
              value={f.minutes}
              onChange={(e) => patch({ minutes: e.target.value })}
            />
          </label>}
          <label>
            远程会话权限
            <select aria-label="远程会话权限" value={f.permission} onChange={(e) => patch({ permission: e.target.value })}>
              {Object.entries(labels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
        </div>
        <div>
          <small>所有持有密钥的客户端均可执行 Bash。只读和工作区修改限制本机写入，仍可能读取项目外文件、联网或通过 SSH 修改服务器。</small>
          {f.permission === 'danger-full-access' && <strong>完全访问允许以当前系统用户的权限操作整台主机。</strong>}
        </div>
        <details>
          <summary>本地网页预览（可选）</summary>
          <label>
            开发站点端口 · 留空关闭
            <input type="number" value={f.site} onChange={(e) => patch({ site: e.target.value })} />
          </label>
          <label>
            Chromium 路径
            <input value={f.chromium} onChange={(e) => patch({ chromium: e.target.value })} />
          </label>
        </details>
      </section>
      <section>
        <h3>本机 Agent 与会话</h3>
        {tick('agent', '允许委派给本机 Agent')}
        <small>
          会消耗本机供应商额度。一次委派可能有多次模型请求。新会话使用所选权限，续接沿用原模型和权限。
        </small>
        <div>
          <b>允许的模型</b>
          <small>首行为默认，最多 12 个。只保留愿意授权的型号。</small>
        </div>
        <div className="model-list">
          {f.routes.map((r: string, i: number) => (
            <div className="model-row" key={r}>
              <span className="name">{r}</span>
              {i === 0 && <span className="badge">默认</span>}
              {i > 0 && (
                <button
                  type="button"
                  className="icon-btn"
                  title="设为默认"
                  aria-label={'设为默认：' + r}
                  onClick={() =>
                    patch({ routes: [r, ...f.routes.filter((x: string) => x !== r)] })
                  }
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="17"
                    height="17"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1L3.2 9.4l6.1-.9z" />
                  </svg>
                </button>
              )}
              <button
                type="button"
                className="icon-btn danger"
                title="移除"
                aria-label={'移除：' + r}
                disabled={busy || f.routes.length <= 1}
                onClick={() => patch({ routes: f.routes.filter((x: string) => x !== r) })}
              >
                <svg
                  viewBox="0 0 24 24"
                  width="17"
                  height="17"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13M10 11v6m4-6v6" />
                </svg>
              </button>
            </div>
          ))}
        </div>
        <div>
          <button
            type="button"
            disabled={busy || f.routes.length >= 12}
            onClick={openAddModel}
          >
            + 添加模型
          </button>
        </div>
        <label>
          新会话预设
          <select value={f.preset} onChange={(e) => patch({ preset: e.target.value })}>
            <option value="">DSH 默认</option>
            {opts.presets?.map((p: string) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <div>
          <b>授权对话{f.sessions?.length ? `（${f.sessions.length}）` : ''}</b>
          <small>Codex 新建的对话会自动加入；也可手动添加其他已打开的同项目对话。</small>
        </div>
        {knownSessions && f.sessions?.length ? (
          <div className={'session-list' + (showAllSessions ? ' expanded' : '')}>
            {(showAllSessions ? f.sessions : f.sessions.slice(0, 3)).map((id: string) => {
              const s = knownSessions.get(id) ?? { id, title: id, model: '', status: 'unavailable' }
              return (
                <div className="session-row" key={id}>
                  <div className="meta">
                    <span className="title" title={s.title}>
                      {s.title}
                    </span>
                    <small title={id}>
                      {[s.model, s.status].filter(Boolean).join(' · ') || id}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="icon-btn danger"
                    title="移除授权"
                    aria-label={'移除授权：' + s.title}
                    disabled={busy}
                    onClick={() => removeSession(id)}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      width="17"
                      height="17"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13M10 11v6m4-6v6" />
                    </svg>
                  </button>
                </div>
              )
            })}
          </div>
        ) : (
          <small>尚未授权任何已打开对话。Codex 新建的对话会自动出现在这里。</small>
        )}
        <div className="row">
          {f.sessions?.length > 3 && (
            <button type="button" onClick={() => setShowAllSessions((v: boolean) => !v)}>
              {showAllSessions ? '收起对话' : `展开全部 ${f.sessions.length} 个对话`}
            </button>
          )}
          <button type="button" disabled={busy} onClick={openAddSession}>
            + 添加对话
          </button>
        </div>
        <small>
          只添加可信对话。共享后远端可查询会话 ID 并继续对话，历史上下文可能影响模型回复。
        </small>
      </section>
      <footer>
        <button disabled={busy || !state?.ready || !f.root} className="primary" onClick={enable}>
          {f.continuous ? (a ? '应用持续授权' : '开启持续授权') : a ? '应用并重新计时' : '开启授权'}
        </button>
        <small>重新授权会停止运行中的命令并清空结果。</small>
      </footer>
      <div role="status">{message}</div>
      {state?.history?.length > 0 && (
        <section>
          <h3>最近的访问</h3>
          {state.history.map((r: any, i: number) => (
            <small key={i}>
              {new Date(r.at).toLocaleString()}　{r.op}　HTTP {r.status}
            </small>
          ))}
        </section>
      )}
      {adding && (
        <div
          className="modal"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setAdding(false)
          }}
        >
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="insp-add-model-title"
          >
            <header>
              <h3 id="insp-add-model-title">添加模型</h3>
              <button
                type="button"
                className="icon-btn"
                title="关闭"
                aria-label="关闭"
                onClick={() => setAdding(false)}
              >
                <svg
                  viewBox="0 0 24 24"
                  width="18"
                  height="18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </header>
            <label>
              本机供应商
              <select value={provider} onChange={(e) => choose(e.target.value)}>
                {(opts.providers ?? []).map((p: string) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <div className="modal-list">
              {modelLoading ? (
                <small>正在读取模型…</small>
              ) : models.length ? (
                models.map((m) => {
                  const full = provider + '/' + m
                  const added = f.routes.includes(full)
                  return (
                    <button
                      key={m}
                      type="button"
                      className="choice"
                      disabled={added || f.routes.length >= 12}
                      onClick={() =>
                        patch({
                          routes: f.routes.includes(full) ? f.routes : [...f.routes, full],
                        })
                      }
                    >
                      <span>{m}</span>
                      <span>{added ? '已添加' : f.routes.length >= 12 ? '已满' : '添加'}</span>
                    </button>
                  )
                })
              ) : (
                <small>该供应商没有可用模型。</small>
              )}
            </div>
            <footer>
              <button type="button" onClick={() => setAdding(false)}>
                完成
              </button>
              <small>只保留愿意授权的型号，最多 12 个。</small>
            </footer>
          </div>
        </div>
      )}
      {addingSession && (
        <div
          className="modal"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setAddingSession(false)
          }}
        >
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="insp-add-session-title"
          >
            <header>
              <h3 id="insp-add-session-title">添加对话</h3>
              <button
                type="button"
                className="icon-btn"
                title="关闭"
                aria-label="关闭"
                onClick={() => setAddingSession(false)}
              >
                <svg
                  viewBox="0 0 24 24"
                  width="18"
                  height="18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </header>
            <label>
              搜索对话
              <input
                value={sessionQuery}
                placeholder="标题、模型或会话 ID"
                onChange={(e) => setSessionQuery(e.target.value)}
              />
            </label>
            <div className="modal-list">
              {candidates.length ? (
                candidates.map((s: any) => (
                  <button
                    key={s.id}
                    type="button"
                    className="choice"
                    disabled={busy}
                    onClick={() => addSession(s.id)}
                  >
                    <span className="choice-main">
                      <span className="choice-title">{s.title}</span>
                      <small>{[s.model, s.status].filter(Boolean).join(' · ')}</small>
                    </span>
                    <span>添加</span>
                  </button>
                ))
              ) : (
                <small>没有可添加的同项目对话。请先在 DSH Web 中打开目标会话。</small>
              )}
            </div>
            <footer>
              <button type="button" onClick={() => setAddingSession(false)}>
                完成
              </button>
              <small>只显示当前项目、权限和模型符合要求的已打开对话。</small>
            </footer>
          </div>
        </div>
      )}
    </div>
  )
}

import * as React from 'react'
import { efforts, isAstra, normalizeEffort } from '../src/dot/core.js'
import { readLetter } from './letter'
import { RemotePanel } from './panel'
import { Direct } from './direct'
import { Icon, Navigation } from './navigation'
import { css } from './dot-style'

async function api(op, args = {}) {
  const res = await fetch('/dot-bridge/control', {
    method: 'POST', redirect: 'error',
    headers: { 'Content-Type': 'application/json', 'X-Dot-Bridge': '1' },
    body: JSON.stringify({ op, ...args }),
  })
  const value = await res.json()
  if (!res.ok) throw Error(value.error || '请求失败')
  return value
}

function MailSettings({ state, run, busy }) {
  const { config, identity, waiting } = state
  const [dot, setDot] = React.useState(config?.dot || '')
  const [env, setEnv] = React.useState(config?.env || 'pod')
  const saved = state.connected && config.dot === dot.trim() && config.env === env.trim()
  return <div className="setup">
    <h3>Dot 邮箱</h3>
    <b>Google 账号</b>
    <p>{identity || config?.sender || '请使用注册 OpenAI 的 Google 账号登录。'}</p>
    <small>授权范围包括读取整个邮箱和发信。插件只查询指定 Dot 的来信。令牌保留在内存中，重启后需要重新连接。</small>
    <div className="inline">
      {identity || waiting
        ? <button disabled={busy} onClick={() => run('disconnect')}>{waiting ? '取消登录' : '断开 Gmail'}</button>
        : <button className="primary" disabled={busy} onClick={() => run('login')}>连接 Gmail</button>}
      {config && !waiting && <button disabled={busy} onClick={() => run('login', { switchAccount: true })}>切换账号</button>}
    </div>
    {!identity && <p>首次登录前，请将 Google 桌面应用的凭据文件保存为 ~/.config/dsh-dot-bridge/google.json。</p>}
    <label>你的 Dot 邮箱<input value={dot} placeholder="…@dotmail.com" onChange={e => setDot(e.target.value)} /></label>
    <label>Codex 云环境<input value={env} onChange={e => setEnv(e.target.value)} /></label>
    <div className="inline">
      <button className="primary" disabled={busy || !identity || !dot.trim() || !env.trim() || saved}
        onClick={() => run('save', { config: { sender: identity, dot: dot.trim(), env: env.trim() } })}>
        {saved ? '设置已保存' : '确认账号并保存'}
      </button>
      <button disabled={busy} onClick={() => run('toggle', { enabled: false })}>停用 Dot</button>
    </div>
    <small>停用后断开 Gmail 并停止接收回传。本机历史会保留。</small>
  </div>
}

function Connections({ state, run, busy, renderFactorySlot, picking, setPicking }) {
  const [remote, choose] = React.useState(!state.enabled || state.connected)
  return <main className="connections">
    <div className="switcher" aria-label="连接设置" role="group">
      <button aria-pressed={remote} onClick={() => choose(true)}>远程工具</button>
      <button aria-pressed={!remote} onClick={() => choose(false)}>Gmail 与 Dot</button>
    </div>
    <div className="history" hidden={!remote}>
      <RemotePanel {...{ renderFactorySlot, picking, setPicking }} />
    </div>
    <div className="history" hidden={remote}>
      {state.enabled ? <MailSettings {...{ state, run, busy }} /> : <div className="intro">
        <h3>从 DSH 发起 Codex 任务</h3>
        <p>Dot 通过 Gmail 接收任务，回复和对话记录保存在本机。只用远程连接时无需开启。</p>
        <button className="primary" disabled={busy} onClick={() => run('toggle', { enabled: true })}>启用 Dot 对话</button>
      </div>}
    </div>
  </main>
}

function Letter({ mail, inbox = false }) {
  const date = new Date(mail.created)
  const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
  return <details className="letter">
    <summary>
      {(!inbox || !mail.subject) && <span className="sender">Dot 来信</span>}
      <span className={mail.subject ? 'preview' : 'preview excerpt'}>{mail.title}</span>
      {inbox && <time title={date.toLocaleString()}>{date.toLocaleDateString()} {time}</time>}
    </summary>
    <div className="message">
      {!inbox && <small>{date.toLocaleString()}</small>}
      {mail.body}
      {mail.original && <details className="original">
        <summary>查看完整邮件</summary>
        {mail.original}
      </details>}
    </div>
  </details>
}

function requested({ model, effort }) {
  return [model, effort && '推理强度 ' + normalizeEffort(effort)].filter(Boolean).join(' · ')
}

function Options({ chat, draft, edit, busy }) {
  const label = requested(draft)
  function updateModel(model) {
    edit({ model, effort: draft.effort === 'Persistent' && !isAstra(model) ? '' : draft.effort })
  }
  return <details className="options">
    <summary>{label ? '请求 ' + label : '模型与推理'}{chat?.task ? ' · 已绑定' : draft.existingTask ? ' · 关联已有任务' : ''}</summary>
    <div className="preferences">
      <label>模型<input aria-label="模型" list="dot-models" placeholder="不指定，可输入模型名称" maxLength={64} disabled={busy}
        value={draft.model} onChange={e => updateModel(e.target.value)} /></label>
      <datalist id="dot-models"><option value="GPT-6.3 Astra" /></datalist>
      <label>推理强度<select aria-label="推理强度" disabled={busy} value={draft.effort} onChange={e => edit({ effort: e.target.value })}>
        <option value="">不指定</option>
        {efforts.map(level => <option key={level} disabled={level === 'Persistent' && !isAstra(draft.model)}>{level}</option>)}
      </select></label>
    </div>
    <small>仅通过邮件请 Dot 设置。本对话沿用上次选择，实际设置以 Dot 确认为准。</small>
    {!chat && <label>关联已有任务（可选）
      <input disabled={busy} value={draft.existingTask} placeholder="填入 Codex 任务 ID 或链接，留空新建"
        onChange={e => edit({ existingTask: e.target.value })} />
    </label>}
    {chat?.task && <small>Codex 任务 ID　{chat.task}</small>}
  </details>
}

function Binding({ chat, state, run, busy }) {
  const [task, change] = React.useState(chat.task || '')
  const pending = !chat.review && state.turns[0]?.status === 'sent' && !state.mails.length
  return <details className="binding">
    <summary>{pending ? '正在建立对话，等待 Dot 返回任务 ID' : chat.task ? '任务 ID 存在冲突' : '缺少明确的任务 ID'} · 手动确认</summary>
    <small>{chat.task ? '来信与已绑定的任务不一致。请核对原 ID，确认后继续。'
      : chat.review ? '请核对历史任务，输入原任务 ID 或链接。绑定后无法更换。'
      : '可先写追问。收到明确的任务 ID 后即可发送，也可核对来信后手动绑定。绑定后无法更换。'}</small>
    <div>
      <input aria-label="Codex 任务 ID 或链接" placeholder="Codex 任务 ID 或链接" value={task}
        readOnly={!!chat.task} onChange={e => change(e.target.value)} />
      <button disabled={!task.trim() || busy} onClick={() => run('bind', { chatId: chat.id, task, config: state.config })}>
        {chat.task ? '确认原任务' : '确认绑定'}
      </button>
    </div>
  </details>
}

function Turn({ turn, mails }) {
  const latest = mails.at(-1)
  return <>
    <article className="user"><b>我</b>
      <small>{new Date(turn.created).toLocaleString()}{requested(turn) && ' · 请求 ' + requested(turn)}</small>
      {turn.prompt}
    </article>
    <article>
      {!turn.answer && latest?.notice
        ? <div className="notice" role="status"><b>Dot · {latest.notice}</b>{latest.hint}</div>
        : <><b>Codex</b>{turn.answer || (turn.status === 'sent' ? '邮件已发出，等待回传…' : '发送未确认，请检查 Gmail 已发送邮件。')}</>}
      {mails.map(m => <Letter key={m.id} mail={m} />)}
    </article>
  </>
}

function Conversation({ state, selected, run, busy, drafts }) {
  const chat = state.chats.find(c => c.id === selected)
  const last = state.turns.at(-1)
  const [draft, setDraft] = React.useState(() => drafts.get(selected) || {
    text: '', existingTask: '', model: last?.model || '', effort: normalizeEffort(last?.effort) || '',
  })
  function edit(update) {
    const next = { ...draft, ...update, id: crypto.randomUUID().replaceAll('-', '') }
    setDraft(next)
    drafts.set(selected, next)
  }
  const history = React.useRef(null)
  const letters = new Map()
  for (const mail of state.mails) {
    if (!letters.has(mail.turn)) letters.set(mail.turn, [])
    letters.get(mail.turn).push(readLetter(mail))
  }
  React.useEffect(() => {
    history.current.scrollTop = history.current.scrollHeight
  }, [last?.id, last?.answer])
  const blocked = !state.connected ? '请在连接设置中确认 Google 账号和 Dot 邮箱'
    : !state.scope ? '请先在「连接设置 → 远程工具」中授权项目'
    : chat && chat.project !== state.scope.root ? '请切回原项目 ' + chat.project
    : selected && !chat ? '请重新选择对话' : ''
  const needsTask = chat && (!chat.task || !!chat.review)
  async function submit() {
    const result = await run('send', {
      prompt: draft.text, existingTask: draft.existingTask.trim(), id: draft.id, grant: state.scope.id,
      chatId: selected, config: state.config, model: draft.model, effort: draft.effort,
    })
    if (result) {
      drafts.delete(selected)
      setDraft({ text: '', existingTask: '', model: draft.model.trim(), effort: draft.effort })
    }
  }
  return <main className="chat">
    <div className="history" ref={history}>
      {!chat && <div className="welcome">
        <h3>今天想让 Codex 做什么？</h3>
        <p>{draft.existingTask.trim() ? '发送后将关联并继续指定任务，不会另建对话。' : <>发送第一条消息后，Dot 会在 {state.config?.env || '云环境'} 新建独立任务。</>}</p>
        <button disabled={busy || !!draft.text} onClick={() => edit({ text: '只检查远程连接，回复版本和授权有效期，不读写项目文件。' })}>填入连接测试</button>
      </div>}
      {state.turns.map(t => <Turn key={t.id} turn={t} mails={letters.get(t.id) || []} />)}
    </div>
    {needsTask && <Binding {...{ chat, state, run, busy }} />}
    <footer>
      <textarea rows={2} aria-label="输入任务" value={draft.text} maxLength={16000} disabled={busy} placeholder="给 Codex 发送消息"
        onChange={e => edit({ text: e.target.value })} />
      <Options {...{ chat, draft, edit, busy }} />
      <small className="destination" title={state.scope?.root}>{blocked || state.scope.root.split('/').pop() + ' · ' + state.config.env}</small>
      <button disabled={!!blocked || !!needsTask || busy || !draft.text.trim()} className="submit" onClick={submit}
        aria-label={chat ? '发送追问' : '发送任务'} title={chat ? '发送追问' : '发送任务'}><Icon name="arrow"/></button>
    </footer>
  </main>
}

function Dialog({ close, renderFactorySlot }) {
  const [menu, showMenu] = React.useState(false)
  const [picking, setPicking] = React.useState(false)
  const dialog = React.useRef(null)
  const drafts = React.useRef(new Map())
  const [selected, select] = React.useState('')
  const [state, update] = React.useState(null)
  const [busy, setBusy] = React.useState(false)
  const [warning, warn] = React.useState('')
  const [mailError, mailWarn] = React.useState('')
  const [epoch, refresh] = React.useState(0)
  // DSH renders its directory picker into document.body, outside the native dialog.
  React.useLayoutEffect(() => {
    if (picking) return
    const el = dialog.current
    el.showModal()
    return () => el.close()
  }, [picking])
  React.useEffect(() => {
    let gone = false, timer
    async function poll() {
      try {
        const data = await api('view', { selected })
        if (!gone) {
          if (!data.enabled) select('setup')
          update({ ...data, selected })
        }
      } catch (err) {
        if (!gone) warn(err.message)
      }
      if (!gone) timer = setTimeout(poll, 3000)
    }
    poll()
    return () => { gone = true; clearTimeout(timer) }
  }, [selected, epoch])
  async function sync() {
    try {
      await api('sync')
      mailWarn('')
      refresh(n => n + 1)
    } catch (err) { mailWarn(err.message) }
  }
  React.useEffect(() => {
    if (!state?.connected) return
    sync()
    const timer = setInterval(sync, 60000)
    return () => clearInterval(timer)
  }, [state?.connected, state?.config?.dot, state?.config?.env])
  async function run(op, args = {}) {
    if (busy) return
    setBusy(true)
    warn('')
    const tab = op === 'login' && window.open('about:blank', '_blank')
    try {
      if (op === 'login' && !tab) throw Error('请允许本机网页打开登录窗口')
      const result = await api(op, args)
      if (result.url) {
        tab.opener = null
        tab.location.replace(result.url)
      }
      if (result.warning) warn(result.warning)
      if (result.selected) select(result.selected)
      if (['save', 'disconnect', 'toggle', 'login'].includes(op)) {
        if (op === 'toggle' || (op === 'save' && state.config?.sender !== state.identity)) drafts.current.clear()
        mailWarn('')
      }
      if (op === 'toggle') select('setup')
      refresh(n => n + 1)
      return result
    } catch (err) {
      if (tab) tab.close()
      warn(op === 'send' || op === 'direct' ? err.message + '。请先检查对话记录再决定是否重试。' : err.message)
    } finally { setBusy(false) }
  }
  function choose(id) {
    select(id)
    showMenu(false)
    warn('')
  }
  const title = { '': '新聊天', dot: 'Dot', inbox: 'Dot 收件箱', setup: '连接设置' }[selected]
    || state?.chats?.find(c => c.id === selected)?.title
  const problem = warning || state?.error || mailError
  return <dialog ref={dialog} className="dotbox" onCancel={event => {
    if (menu) { event.preventDefault(); showMenu(false) }
    else close()
  }} aria-label="Dot 对话">
    <style>{css}</style>
    <header>
      <button className="menu" aria-label="聊天菜单" aria-expanded={menu} onClick={() => showMenu(!menu)}><Icon name="menu"/></button>
      <strong className="brand">Codex Relay</strong>
      <strong className="page-title">{title}</strong>
      <small className="mail-status">{state?.enabled && (state.connected ? 'Gmail 已连接' : state.waiting ? '等待 Google 授权' : state.identity ? '请确认账号' : 'Gmail 未连接')}</small>
      {state?.connected && <button onClick={sync} aria-label="检查来信" title="检查来信"><Icon name="refresh"/></button>}
      <button onClick={close} aria-label="关闭" title="关闭"><Icon name="close"/></button>
    </header>
    {problem && <div className="warning" role="alert">{problem}</div>}
    {!state && warning && <div className="history">
      <RemotePanel {...{ renderFactorySlot, picking, setPicking }} />
    </div>}
    {state && <section className={menu ? 'menu-open' : ''}>
      <Navigation key={JSON.stringify(state.config)} {...{ state, selected, busy, choose, run }} />
      {menu && <button className="scrim" aria-label="收起菜单" onClick={() => showMenu(false)} />}
      {state.selected !== selected || (!state.enabled && selected !== 'setup') ? null
        : selected === 'setup' ? <Connections {...{ state, run, busy, renderFactorySlot, picking, setPicking }} />
        : selected === 'dot' ? <Direct {...{ state, run, busy }} drafts={drafts.current} />
        : selected === 'inbox' ? <div className="history inbox">
          <small>{state.synced ? '上次同步 ' + new Date(state.synced).toLocaleString() : '尚未同步'}</small>
          {state.mails.length ? state.mails.map(m => <Letter key={m.id} mail={readLetter(m)} inbox />)
            : <p>暂无 Dot 来信</p>}
        </div> : <Conversation key={selected} {...{ state, selected, run, busy }} drafts={drafts.current} />}
    </section>}
  </dialog>
}

export function Launcher({ wide, renderFactorySlot }) {
  const [open, setOpen] = React.useState(false)
  return <div>
    <button aria-label="Dot 对话" title="Dot 对话"
      style={{ padding: '6px 12px', cursor: 'pointer', color: 'inherit', border: 0, background: 'transparent', font: 'inherit' }} onClick={() => setOpen(true)}>
      <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}><Icon name="dot" />{wide ? 'Dot 对话' : 'Dot'}</span>
    </button>
    {open && <Dialog renderFactorySlot={renderFactorySlot} close={() => setOpen(false)} />}
  </div>
}

import { useMailSync } from './mail-sync'
import * as React from 'react'
import { Composer, packFiles, SentFiles } from './composer'
import { requested } from './model-picker'
import { initialChoices } from '../src/dot/core.js'
import { readLetter } from './letter'
import { RemotePanel } from './panel'
import { Direct } from './direct'
import { Icon } from './icon'
import { Navigation } from './navigation'
import { WebSettings, WebBinding, devices } from './web'
import { css } from './dot-style'

async function api(op, args = {}) {
  const upload = args.files?.length
  if (upload) args = { ...args, files: await packFiles(args.files) }
  const res = await fetch('/dot-bridge/control', {
    method: 'POST', redirect: 'error',
    headers: { 'Content-Type': 'application/json', 'X-Dot-Bridge': '1', ...(upload ? { 'X-Dot-Files': '1' } : {}) },
    body: JSON.stringify({ op, ...args }),
  })
  const value = await res.json()
  if (!res.ok) throw Error(value.error || '请求失败')
  return value
}

function MailSettings({ state, run, busy }) {
  const { config, identity, waiting, restoring, savedGmail } = state
  const [switching, switchAccount] = React.useState(false)
  const [checked, setChecked] = React.useState(false)
  const login = !waiting && !restoring && (!identity || switching)
  function startLogin(other) {
    run('login', { switchAccount: other, rememberGmail: checked })
    switchAccount(false)
    setChecked(false)
  }
  const [dot, setDot] = React.useState(config?.dot || '')
  const [env, setEnv] = React.useState(config?.env || 'pod')
  const saved = state.connected && !(state.rememberGmail && !savedGmail) && config.dot === dot.trim() && config.env === env.trim()
  return <div className="setup">
    <h3>Dot 邮箱</h3>
    <b>Google 账号</b>
    <p>{identity || config?.sender || '请使用注册 OpenAI 的 Google 账号登录。'}</p>
    <small>Google 授权包括读取整个邮箱和发信。插件只查询指定 Dot 的来信。</small>
    {login && <label className="remember-gmail">
      <input type="checkbox" checked={checked} disabled={busy} onChange={e => setChecked(e.target.checked)}/>
      记住我
    </label>}
    <small className="oauth-note">如果 Google OAuth 应用仍处于外部测试状态，刷新令牌通常只有 7 天有效期，届时仍需重新登录。</small>
    <div className="inline">
      {login ? <>
        <button className="primary" disabled={busy} onClick={() => startLogin(switching)}>
          {switching ? '登录其他账号' : '连接 Gmail'}
        </button>
        {switching ? <button disabled={busy} onClick={() => { switchAccount(false); setChecked(false) }}>取消</button>
          : config && <button disabled={busy} onClick={() => startLogin(true)}>切换账号</button>}
      </> : waiting ? <button disabled={busy} onClick={() => run('disconnect')}>取消登录</button>
        : restoring ? <span>正在恢复 Gmail 连接…</span>
        : <>
          <button disabled={busy} onClick={() => run('disconnect')}>退出登录</button>
          <button disabled={busy} onClick={() => switchAccount(true)}>切换账号</button>
        </>}
      {savedGmail && !switching && <button disabled={busy} onClick={() => run('forgetGmail')}
        title="清除本机保存的授权，保留本次登录">清除保存的授权</button>}
    </div>
    {!identity && !savedGmail && <p>首次登录前，请将 Google 桌面应用的凭据文件保存为 ~/.config/dsh-dot-bridge/google.json。</p>}
    <label>你的 Dot 邮箱<input value={dot} placeholder="…@dotmail.com" onChange={e => setDot(e.target.value)} /></label>
    <label>Codex 云环境<input value={env} onChange={e => setEnv(e.target.value)} /></label>
    <div className="inline">
      <button className="primary" disabled={busy || !identity || !dot.trim() || !env.trim() || saved}
        onClick={() => run('save', { config: { sender: identity, dot: dot.trim(), env: env.trim() } })}>
        {saved ? '设置已保存' : '确认账号并保存'}
      </button>
      <button disabled={busy} onClick={() => run('toggle', { enabled: false })}>停用 Dot</button>
    </div>
    <small>停用 Dot 会退出 Gmail 并停止邮件任务回传，保留本机历史。</small>
  </div>
}

function Connections({ state, run, busy, renderFactorySlot, picking, setPicking }) {
  const [remote, choose] = React.useState(state.device ? 'web' : !state.dotEnabled || state.connected)
  return <main className="connections">
    <div className="switcher" aria-label="连接设置" role="group">
      <button aria-pressed={remote === true} onClick={() => choose(true)}>远程工具</button>
      <button aria-pressed={remote === 'web'} onClick={() => choose('web')}>网页连接</button>
      <button aria-pressed={remote === false} onClick={() => choose(false)}>Gmail 与 Dot</button>
    </div>
    <div className="history" hidden={remote !== true}>
      <RemotePanel {...{ renderFactorySlot, picking, setPicking }} />
    </div>
    <div className="history" hidden={remote !== 'web'}>
      {remote === 'web' && <WebSettings key={state.device} {...{ state, run, busy }}/>}
    </div>
    <div className="history" hidden={remote !== false}>
      {state.dotEnabled ? <MailSettings {...{ state, run, busy }} /> : <div className="intro">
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

function Turn({ turn, mails }) {
  const latest = mails.at(-1)
  return <>
    <article className="user"><b>我</b>
      <small>{new Date(turn.created).toLocaleString()}{requested(turn) && ' · 请求 ' + requested(turn)}</small>
      <SentFiles files={turn.files}/>
      {turn.prompt}
    </article>
    <article>
      {turn.device ? <><b>{devices[turn.device]}</b>
        {turn.answer || (turn.status !== 'sent' ? '未确认发送结果，请先检查原网页。'
          : turn.relay ? '已点击提交，等待 Tailscale 回传…' : '已点击提交，请在原网页查看回复。')}</>
        : !turn.answer && latest?.notice
        ? <div className="notice" role="status"><b>Dot · {latest.notice}</b>{latest.hint}</div>
        : <><b>Codex</b>{turn.answer || (turn.status === 'sent' ? '邮件已发出，等待回传…' : '发送未确认，请检查 Gmail 已发送邮件。')}</>}
      {mails.map(m => <Letter key={m.id} mail={m} />)}
    </article>
  </>
}

function Conversation({ state, selected, run, busy, drafts, remember }) {
  const chat = state.chats.find(c => c.id === selected)
  const { device, scope, config } = state
  const [mail, setMail] = React.useState(!device || (chat && !chat.page && state.dotEnabled))
  const web = !!chat?.standalone || (!!device && !(mail && state.dotEnabled))
  const [reply, setReply] = React.useState(true)
  const relay = !!scope && reply
  const args = { device, config, grant: scope?.id, chatId: selected, page: chat?.page }
  const last = state.turns.at(-1)
  const saved = state.choices || last
  const [draft, setDraft] = React.useState(() => drafts.get(selected) || {
    text: '', ...initialChoices(saved),
  })
  function edit(update) {
    const next = { ...draft, ...update, id: crypto.randomUUID().replaceAll('-', '') }
    setDraft(next)
    drafts.set(selected, next)
    if (chat && ('model' in update || 'effort' in update || 'tier' in update)) remember(chat.id, next)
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
  const blocked = web ? (
    !device ? '请在连接设置中选择浏览器' : !chat?.page ? '请先绑定网页会话'
    : chat.project && scope && chat.project !== scope.root ? '请切回原项目 ' + chat.project
    : draft.files?.length && !relay ? '附件需要开启 Tailscale 回传' : ''
  ) : state.restoring ? '正在恢复 Gmail 连接…'
    : !state.connected ? '请在连接设置中确认 Google 账号和 Dot 邮箱'
    : !state.scope ? '请先在「连接设置 → 远程工具」中授权项目'
    : chat && chat.project !== state.scope.root ? '请切回原项目 ' + chat.project
    : selected && !chat ? '请重新选择对话' : ''
  const needsTask = !web && chat && (!chat.task || !!chat.review)
  async function submit() {
    let result
    if (web) {
      const preview = await run('webShow', args)
      if (!preview) return
      if (!preview.blank) return window.alert('网页已有草稿，请先处理原网页输入栏。')
      if (preview.busy && !window.confirm('「' + chat.title + '」正在运行。将本条消息作为引导发送？')) return
      result = await run('webSend', {
        ...args, id: draft.id, prompt: draft.text.trim() ? draft.text : '请查看附件。',
        files: draft.files, relay, mode: preview.busy ? 'steer' : 'send',
      })
    } else result = await run('send', {
      prompt: draft.text.trim() ? draft.text : '请查看附件。', files: draft.files, emailImages: draft.emailImages,
      tier: draft.tier, id: draft.id, grant: state.scope.id,
      chatId: selected, config: state.config, model: draft.model, effort: draft.effort,
    })
    if (result) {
      drafts.delete(selected)
      setDraft({ text: '', tier: draft.tier, memory: draft.memory, model: draft.model.trim(), effort: draft.effort })
    }
  }
  return <main className="chat">
    {!!device && <div className="web-bar">
      <div className="inline">
        <button aria-pressed={web} disabled={busy} onClick={() => setMail(false)}>{devices[device]}</button>
        {state.dotEnabled && !chat?.standalone && <button disabled={busy} aria-pressed={!web} onClick={() => setMail(true)}>Gmail 与 Dot</button>}
        {web && chat?.page && <>
          <button disabled={busy} onClick={() => run('webShow', args)} title={chat.page}>切到此会话</button>
          {!chat.standalone && <button disabled={busy} onClick={() => {
            if (window.confirm('解除网页绑定并保留原 Dot 记录？')) run('webUnlink', args)
          }}>解除网页绑定</button>}
        </>}
      </div>
      {web && chat && !chat.page && !chat.review && <WebBinding {...{ chat, state, busy, run }}/>}
    </div>}
    <div className="history" ref={history}>
      {!chat && web && <div className="welcome">
        <h3>继续网页会话</h3>
        <WebBinding {...{ chat, state, busy, run }}/>
      </div>}
      {!chat && !web && <div className="welcome">
        <h3>今天想让 Codex 做什么？</h3>
        <p>首条消息会让 Dot 在 {state.config?.env || '云环境'} 新建 Codex 对话，追问自动续接。</p>
      </div>}
      {state.turns.map(t => <Turn key={t.id} turn={t} mails={letters.get(t.id) || []} />)}
    </div>
    {!!chat?.review && <div className="notice">无法确认原对话可由 Dot 继续。记录已保留，请从「新聊天」开始。</div>}
    {needsTask && !chat.review && <small className="composer-alert">
      {state.turns[0]?.status === 'sent' || state.mails.length
        ? '正在建立对话，等待 Dot 确认。可以先写追问，或点「检查来信」。'
        : '发送未确认，请先检查 Gmail 已发送邮件。'}
    </small>}
    {web && !!chat?.page && !!device && <div className="web-info">
      {scope ? <label><input type="checkbox" checked={relay} disabled={busy} onChange={e => setReply(e.target.checked)}/>
        Tailscale 回传及附件 · {scope.root.split('/').pop()}</label> : <small>当前无项目授权，回复请在原网页查看。</small>}
      <small>{relay ? '本轮会附带回传说明' : '只发送原文'} · 会话 {chat.page.slice(-8)}</small>
    </div>}
    {!web && !needsTask && state.scope && state.config && <div className="task-info">
      <span title={state.scope.root}>{state.scope.root.split('/').pop()} · {state.config.env}</span>
    </div>}
    {!chat?.review && (!web || chat?.page) && <Composer {...{ draft, edit, busy, submit, web }} blocked={blocked} waiting={needsTask}
      action={web ? '发送到网页' : chat ? '发送追问' : '发送任务'}/>}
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
  const [viewError, showViewError] = React.useState('')
  const preferences = React.useRef(Promise.resolve())
  const [epoch, refresh] = React.useState(0)
  const mail = useMailSync(state, api, refresh)
  // Serialize slider changes so a slow response cannot roll back the latest choice.
  function remember(chatId, { model, effort, tier }) {
    const config = state.config
    preferences.current = preferences.current
      .then(() => api('remember', { config, chatId, model, effort, tier }))
      .catch(err => warn('聊天设置未保存。' + err.message))
  }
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
          showViewError('')
          if (!data.enabled) select('setup')
          else if (selected && !['setup','dot','inbox'].includes(selected) && !data.chats.some(c => c.id === selected)) select('')
          update({ ...data, selected })
        }
      } catch (err) {
        if (!gone) showViewError('本机状态刷新失败，正在重试。' + err.message)
      }
      if (!gone) timer = setTimeout(poll, 3000)
    }
    poll()
    return () => { gone = true; clearTimeout(timer) }
  }, [selected, epoch])
  async function run(op, args = {}) {
    if (busy) return
    setBusy(true)
    warn('')
    const tab = op === 'login' && window.open('about:blank', '_blank')
    try {
      if (op === 'login' && !tab) throw Error('请允许本机网页打开登录窗口')
      if (op === 'send' || op === 'deleteChat' || op === 'save' || op === 'toggle') await preferences.current
      const result = await api(op, args)
      if (op === 'login' && result.url) {
        tab.opener = null
        tab.location.replace(result.url)
      }
      if (result.warning) warn(result.warning)
      if (result.selected) select(result.selected)
      if (op === 'toggle' || op === 'save') drafts.current.clear()
      if (op === 'deleteChat') {
        drafts.current.delete(args.chatId)
        if (selected === args.chatId) choose('')
      }
      if (op === 'toggle') select('setup')
      refresh(n => n + 1)
      return result
    } catch (err) {
      if (tab) tab.close()
      warn(op === 'send' || op === 'webSend' || op === 'direct' ? err.message + '。请先检查对话记录再决定是否重试。' : err.message)
    } finally { setBusy(false) }
  }
  function choose(id) {
    select(id)
    showMenu(false)
    warn('')
  }
  const title = { '': '新聊天', dot: 'Dot', inbox: 'Dot 收件箱', setup: '连接设置' }[selected]
    || state?.chats?.find(c => c.id === selected)?.title
  const problem = warning || state?.error || viewError
  const mailIssue = state?.connected && mail.error
  const mailHint = mailIssue ? mail.error + '。将自动重试，点击可立即检查来信。' : '检查来信'
  const connection = state?.device && !state.dotEnabled ? devices[state.device] : mailIssue ? (/重新连接|授权已失效/.test(mail.error) ? '请重连 Gmail' : '收信延迟')
    : state?.restoring ? '正在恢复 Gmail…' : state?.connected ? 'Gmail 已连接' : state?.waiting ? '等待 Google 授权' : state?.identity ? '请确认账号' : 'Gmail 未连接'
  return <dialog ref={dialog} className="dotbox" onCancel={event => {
    if (menu) { event.preventDefault(); showMenu(false) }
    else close()
  }} aria-label="Dot 对话">
    <style>{css}</style>
    <header>
      <button className="menu" aria-label="聊天菜单" aria-expanded={menu} onClick={() => showMenu(!menu)}><Icon name="menu"/></button>
      <strong className="brand">Codex Relay</strong>
      <strong className="page-title">{title}</strong>
      {state?.enabled && <small className="mail-status" data-issue={!!mailIssue} title={mailIssue ? mailHint : undefined}>{connection}</small>}
      {state?.connected && <button onClick={mail.check} className="check-mail" aria-busy={mail.pending}
        data-issue={!!mailIssue} aria-label="检查来信" title={mailHint}><Icon name="refresh"/></button>}
      <button onClick={close} aria-label="关闭" title="关闭"><Icon name="close"/></button>
    </header>
    {problem && <div className="warning" role="alert">{problem}
      {warning && <button aria-label="关闭提示" onClick={() => warn('')}><Icon name="close" size={15}/></button>}
    </div>}
    {!state && viewError && <div className="history">
      <RemotePanel {...{ renderFactorySlot, picking, setPicking }} />
    </div>}
    {state && <section className={menu ? 'menu-open' : ''}>
      <Navigation key={JSON.stringify(state.config)} {...{ state, selected, busy, choose, run }} />
      {menu && <button className="scrim" aria-label="收起菜单" onClick={() => showMenu(false)} />}
      {state.selected !== selected || (!state.enabled && selected !== 'setup') ? null
        : selected === 'setup' ? <Connections {...{ state, run, busy, renderFactorySlot, picking, setPicking }} />
        : selected === 'dot' ? <Direct {...{ state, run, busy }} drafts={drafts.current} />
        : selected === 'inbox' ? <div className="history inbox">
          {mailIssue && <p className="notice" role="status">来信同步失败。{mail.error}。将自动重试。</p>}
          <small>{state.synced ? '上次同步 ' + new Date(state.synced).toLocaleString() : '尚未同步'}</small>
          {state.mails.length ? state.mails.map(m => <Letter key={m.id} mail={readLetter(m)} inbox />)
            : <p>暂无 Dot 来信</p>}
        </div> : <Conversation key={selected + state.device + !!state.dotEnabled} {...{ state, selected, run, busy, remember }} drafts={drafts.current} />}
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

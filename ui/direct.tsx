import * as React from 'react'
import { readLetter } from './letter'
import { Icon } from './navigation'

function Message({ mail }) {
  const letter = mail.outgoing ? mail : readLetter(mail)
  return <article className={mail.outgoing ? 'user' : ''}>
    <small>{mail.outgoing ? '我' : 'Dot'} · {new Date(mail.created).toLocaleString()}{!!mail.outgoing && !mail.thread && ' · 发送未确认，请检查 Gmail'}</small>
    {letter.body}
    {letter.original && <details className="original"><summary>查看完整邮件</summary>{letter.original}</details>}
  </article>
}

export function Direct({ state, run, drafts, busy }) {
  const [draft, set] = React.useState(() => drafts.get('dot') || { text: '' })
  const history = React.useRef(null)
  const last = state.direct.at(-1)
  React.useEffect(() => {
    history.current.scrollTop = history.current.scrollHeight
  }, [last?.id])

  function edit(text) {
    const next = { id: crypto.randomUUID().replaceAll('-', ''), text }
    drafts.set('dot', next)
    set(next)
  }
  async function submit() {
    const sent = await run('direct', { config: state.config, prompt: draft.text, id: draft.id })
    if (sent) {
      drafts.delete('dot')
      set({ text: '' })
    }
  }
  return <main className="chat">
    <div className="history" ref={history}>
      {!last && <div className="welcome">
        <Icon name="dot" size={42}/><h3>和 Dot 聊聊</h3>
        <p>直接发送邮件，不附加 Codex 任务指令。回复会在这里显示。</p>
      </div>}
      {state.direct.map(m => <Message key={(m.outgoing ? 'out' : 'in') + m.id} mail={m} />)}
    </div>
    <footer>
      <textarea aria-label="给 Dot 发邮件" rows={2} placeholder="给 Dot 发邮件" value={draft.text}
        disabled={busy} maxLength={16000} onChange={e => edit(e.target.value)} />
      <small style={{ flex: 1 }}>{state.connected ? '邮件 · ' + state.config.dot : '请先在连接设置中连接 Gmail'}</small>
      <button className="submit" aria-label="发送给 Dot" title="发送给 Dot"
        disabled={!state.connected || busy || !draft.text.trim()} onClick={submit}><Icon name="arrow"/></button>
    </footer>
  </main>
}

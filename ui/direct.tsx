import { Composer, SentFiles } from './composer'
import * as React from 'react'
import { readLetter } from './letter'
import { Icon } from './navigation'

function Message({ mail }) {
  const letter = mail.outgoing ? mail : readLetter(mail)
  return <article className={mail.outgoing ? 'user' : ''}>
    <small>{mail.outgoing ? '我' : 'Dot'} · {new Date(mail.created).toLocaleString()}{!!mail.outgoing && !mail.thread && ' · 发送未确认，请检查 Gmail'}</small>
    <SentFiles files={mail.files}/>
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

  function edit(update) {
    const next = { ...draft, ...update, id: crypto.randomUUID().replaceAll('-', '') }
    drafts.set('dot', next)
    set(next)
  }
  async function submit() {
    const sent = await run('direct', { config: state.config, prompt: draft.text.trim() ? draft.text : '请查看附件。', files: draft.files, id: draft.id })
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
    <Composer {...{ draft, edit, busy, submit }} direct action="发送给 Dot"
      blocked={state.connected ? '' : '请先在连接设置中连接 Gmail'}
      destination={state.connected ? '邮件 · ' + state.config.dot : ''}/>
  </main>
}

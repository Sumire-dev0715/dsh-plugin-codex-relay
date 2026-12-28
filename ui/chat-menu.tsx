import * as React from 'react'
import { Icon } from './icon'

// Fixed positioning leaves the scrolling sidebar without leaving the native dialog.
function place(panel, anchor, secondary = false) {
  const box = panel.closest('dialog').getBoundingClientRect()
  const rect = anchor.getBoundingClientRect()
  const clamp = (value, min, max) => Math.max(min + 8, Math.min(value, max - 8))
  const width = panel.offsetWidth
  const height = panel.offsetHeight
  const left = secondary ? rect.right + 11 : rect.left
  const top = secondary ? rect.top - 6 : rect.bottom + 3
  panel.style.left = clamp(left, box.left, box.right - width) + 'px'
  panel.style.top = clamp(top, box.top, box.bottom - height) + 'px'
}

export function ChatMenu({ action, state, close, run, busy, reveal }) {
  const { anchor, chat } = action
  const [page, show] = React.useState('main')
  const [name, rename] = React.useState(chat.title)
  const root = React.useRef(null)
  const main = React.useRef(null)
  const move = React.useRef(null)
  const folders = React.useRef(null)
  const compact = anchor.closest('dialog').clientWidth < 520
  const moving = page === 'move'
  const deleting = page === 'delete'
  const editing = deleting || page === 'rename'

  React.useLayoutEffect(() => {
    const panel = main.current || folders.current
    place(panel, anchor)
    if (moving && !compact) place(folders.current, move.current, true)
    if (!editing && !moving) main.current.querySelector('button')?.focus({ preventScroll: true })
    if (moving && compact) folders.current.querySelector('button')?.focus({ preventScroll: true })
  }, [page, compact, state.folders.length])

  React.useEffect(() => {
    function outside(event) {
      if (!root.current?.contains(event.target) && !anchor.contains(event.target)) close()
    }
    function escape(event) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      if (page !== 'main') show('main')
      else { close(); anchor.focus({ preventScroll: true }) }
    }
    const rail = anchor.closest('.recents')
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('keydown', escape, true)
    window.addEventListener('resize', close)
    rail?.addEventListener('scroll', close)
    return () => {
      document.removeEventListener('pointerdown', outside, true)
      document.removeEventListener('keydown', escape, true)
      window.removeEventListener('resize', close)
      rail?.removeEventListener('scroll', close)
    }
  }, [anchor, page, close])

  async function change(op, args) {
    const result = await run(op, { ...args, chatId: chat.id, config: state.config })
    if (!result) return
    if (op === 'move') reveal(args.folderId)
    close()
  }
  function keys(e) {
    if (editing) return
    if (e.key === 'ArrowRight' && e.target === move.current) {
      e.preventDefault()
      show('move')
      requestAnimationFrame(() => folders.current?.querySelector('button:not(:disabled)')?.focus())
    }
    if (e.key === 'ArrowLeft' && moving) { e.preventDefault(); show('main') }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const buttons = [...e.target.closest('.chat-popup').querySelectorAll('button:not(:disabled)')]
    const step = e.key === 'ArrowDown' ? 1 : -1
    buttons[(buttons.indexOf(e.target) + step + buttons.length) % buttons.length]?.focus()
  }
  return <div className="chat-actions" ref={root} onKeyDown={keys}>
    {editing ? <form ref={main} className="chat-popup chat-confirm" onSubmit={event => {
      event.preventDefault()
      if (busy) return
      if (deleting) change('deleteChat', { confirm: true })
      else if (name.trim()) change('renameChat', { name })
    }}>
      <b>{deleting ? '删除本机聊天？' : '重命名聊天'}</b>
      {deleting ? <p>「{chat.title}」的本机聊天记录和待取附件将删除。Dot 收件箱、Gmail 和云端对话会保留，运行中的任务不会停止。</p>
        : <input aria-label="聊天名称" maxLength={80} autoFocus onFocus={e => e.target.select()}
            value={name} onChange={e => rename(e.target.value)} />}
      <div>
        <button type="button" autoFocus={deleting} disabled={busy} onClick={close}>取消</button>
        <button className={deleting ? 'danger' : 'primary'} type="submit" disabled={busy || (!deleting && !name.trim())}>
          {deleting ? '确认删除' : '保存'}
        </button>
      </div>
    </form> : <>
      {(!compact || !moving) && <div className="chat-popup" ref={main} role="group" aria-label="聊天操作">
        <button type="button" onMouseEnter={() => show('main')} onClick={() => show('rename')}>
          <Icon name="compose" size={17}/>重命名</button>
        <button type="button" ref={move} aria-expanded={moving}
          onPointerEnter={e => { if (!compact && e.pointerType === 'mouse') show('move') }}
          onClick={() => show('move')}>
          <Icon name="folder" size={17}/>移动到<span className="aside"><Icon name="next" size={15}/></span>
        </button>
        <hr/>
        <button type="button" className="danger" onMouseEnter={() => show('main')} onClick={() => show('delete')}>
          <Icon name="trash" size={17}/>删除</button>
      </div>}
      {moving && <div className="chat-popup folder-targets" ref={folders} role="group" aria-label="目标文件夹">
        {compact && <button type="button" onClick={() => show('main')}>‹　返回</button>}
        {state.folders.map(folder => <button type="button" key={folder.id}
          title={folder.name} disabled={busy || chat.folder === folder.id}
          onClick={() => change('move', { folderId: folder.id })}>
          <Icon name="folder" size={17}/><span>{folder.name}</span>
          {chat.folder === folder.id && <span className="aside"><Icon name="check" size={17}/></span>}
        </button>)}
      </div>}
    </>}
  </div>
}

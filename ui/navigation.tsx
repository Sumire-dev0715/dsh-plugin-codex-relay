import * as React from 'react'

import { Icon } from './icon'
import { ChatMenu } from './chat-menu'

const alphabet = new Intl.Collator('zh-CN', { numeric: true, sensitivity: 'base' })

function Organizer({ action, state, busy, run, close, reveal }) {
  const { folder } = action
  const [name, setName] = React.useState(folder?.name || '')
  const [deleting, confirmDelete] = React.useState(false)
  const label = deleting ? '删除文件夹' : folder ? '重命名文件夹' : '新建文件夹'
  async function submit(event) {
    event.preventDefault()
    const op = deleting ? 'deleteFolder' : folder ? 'renameFolder' : 'createFolder'
    const result = await run(op, { config: state.config, name, folderId: folder?.id })
    if (result) {
      if (deleting) reveal('default')
      close()
    }
  }
  return <form className="organizer" onSubmit={submit} onKeyDown={event => {
    if (event.key === 'Escape') { event.preventDefault(); close() }
  }}>
    <b>{label}</b>
    {deleting ? <small>删除「{folder.name}」后，聊天将移回默认文件夹。</small>
      : <input autoFocus maxLength={40} aria-label="文件夹名称" placeholder="文件夹名称"
        value={name} onChange={e => setName(e.target.value)} />}
    <div>
      {folder && !deleting && <button type="button" className="remove" disabled={busy} onClick={() => confirmDelete(true)}>删除</button>}
      <button type="button" disabled={busy} onClick={close}>取消</button>
      <button type="submit" className={deleting ? 'remove' : 'primary'}
        disabled={busy || (!deleting && !name.trim())}>
        {deleting ? '确认删除' : folder ? '保存' : '创建'}
      </button>
    </div>
  </form>
}

export function Navigation({ state, selected, choose, busy, run }) {
  const [action, edit] = React.useState(null)
  const close = React.useCallback(() => edit(null), [])
  const [collapsed, collapse] = React.useState({})
  function reveal(id) { collapse(old => ({ ...old, [id]: false })) }
  const current = state.chats?.find(c => c.id === selected)
  React.useEffect(() => {
    if (current) reveal(current.folder)
  }, [selected, current?.folder])
  const [byName, sort] = React.useState(false)
  const chats = state.chats || []
  const ordered = byName ? [...chats].sort((a, b) => alphabet.compare(a.title, b.title)) : chats
  const groups = new Map((state.folders || []).map(f => [f.id, []]))
  for (const chat of ordered) groups.get(chat.folder)?.push(chat)
  function more(label, value) {
    return <button className="more" title={label} aria-label={label} disabled={busy} aria-expanded={value.chat ? action?.chat?.id === value.chat.id : undefined}
      onClick={event => edit(action?.anchor === event.currentTarget ? null : { ...value, anchor: event.currentTarget })}>
      <Icon name="more" size={17}/>
    </button>
  }
  function item(id, label, icon = '') {
    return <button key={id} type="button" disabled={busy} title={label}
      aria-current={selected === id ? 'page' : undefined} onClick={() => { edit(null); choose(id) }}>
      {icon && <Icon name={icon} />}<span>{label}</span>
    </button>
  }
  return <><nav aria-label="聊天导航">
    {state.enabled && <>
      {item('', '新聊天', 'compose')}
      {state.dotEnabled && item('dot', 'Dot', 'dot')}
      {state.dotEnabled && item('inbox', 'Dot 收件箱', 'inbox')}
      <div className="sortbar">
        <span>{byName ? '名称' : '最近'}</span>
        <button type="button" aria-label={byName ? '按最近时间排序' : '按名称排序'}
          title={byName ? '按最近时间排序' : '按名称排序'} onClick={() => sort(!byName)}><Icon name="sort" size={17}/></button>
        <button type="button" disabled={(!state.config && !state.device) || busy} aria-label="新建文件夹" title="新建文件夹"
          onClick={() => edit({})}><Icon name="addFolder" size={18}/></button>
      </div>
      {action && !action.chat && <Organizer key={action.folder?.id || 'new'}
        {...{ action, state, run, busy, reveal }} close={() => edit(null)} />}
      <div className="recents">
        {(state.folders || []).map(folder => {
          const open = !collapsed[folder.id]
          const members = groups.get(folder.id)
          return <div key={folder.id} className="folder">
            <div className="nav-row">
              <button aria-expanded={open} aria-label={folder.name} title={folder.name}
                onClick={() => collapse({ ...collapsed, [folder.id]: open })}>
                <Icon name={open ? 'openFolder' : 'folder'} size={18}/>
                <span>{folder.name}</span><small>{members.length}</small>
              </button>
              {folder.id !== 'default' && more('管理文件夹 ' + folder.name, { folder })}
            </div>
            {open && <div className="members">{members.map(chat =>
              <div key={chat.id} className="nav-row">
                {item(chat.id, chat.title)}
                {more('聊天操作 ' + chat.title, { chat })}
              </div>)}</div>}
          </div>
        })}
      </div>
    </>}
    <div className="settings-link">{item('setup', '连接设置', 'settings')}</div>
  </nav>
    {action?.chat && chats.some(c => c.id === action.chat.id) &&
      <ChatMenu key={action.chat.id} {...{ action, state, close, run, busy, reveal }}/>}
  </>
}

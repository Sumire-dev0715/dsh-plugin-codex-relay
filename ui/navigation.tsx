import * as React from 'react'

const icons = {
  plus: <path d="M12 3v18M3 12h18"/>,
  bolt: <path d="M13.8 2 4 13h6.7L9.5 22 20 10h-7.3z"/>,
  check: <path d="m4 12 5 5L20 6"/>,
  next: <path d="m9 5 7 7-7 7"/>,
  file: <path d="M5 3h9l5 5v13H5zm9 0v6h5M9 13h6m-6 4h4"/>,
  compose: <><path d="M12 4H6a3 3 0 0 0-3 3v11a3 3 0 0 0 3 3h11a3 3 0 0 0 3-3v-6"/><path d="m9 15 1-4 8-8a2.1 2.1 0 0 1 3 3l-8 8zM17 4l3 3"/></>,
  dot: <><path d="M6.3 17.5A4.7 4.7 0 0 1 3.7 9a4.7 4.7 0 0 1 6.1-5 5.2 5.2 0 0 1 8.6 2.4 5 5 0 0 1 1 9.2 4.9 4.9 0 0 1-7 4.3 4.3 4.3 0 0 1-6.1-2.4Z"/><path d="M7.4 9.5a2.4 2.4 0 0 1 2.9-1.9M13.5 7.1a2.5 2.5 0 0 1 2.6 2.1"/></>,
  inbox: <><rect x="2.8" y="4.8" width="18.4" height="14.4" rx="3"/><path d="m4 7 8 6 8-6"/></>,
  settings: <><path d="M9.5 3.7 10 2h4l.5 1.7 2 1.2 1.8-.4 2.1 3.6-1.3 1.5v2.5l1.7 1.5-1.9 3.6-2.2-.3-2.1 1.3L14 21h-4l-.6-2.8-2.1-1.3-2.2.3-1.9-3.6 1.7-1.5V9.6L3.6 8.1l2.1-3.6 1.8.4z"/><circle cx="12" cy="11.3" r="3.1"/></>,
  folder: <path d="M2 7V5a1.5 1.5 0 0 1 1.5-1.5h5l2.6 3H20a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z"/>,
  openFolder: <><path d="M2 18V5a1.5 1.5 0 0 1 1.5-1.5h5l2.5 3h8a2 2 0 0 1 2 2"/><path d="m2 18 3-7h17l-3 8a2 2 0 0 1-2 1H4a2 2 0 0 1-2-2Z"/></>,
  addFolder: <path d="M11 20H4a2 2 0 0 1-2-2V5a1.5 1.5 0 0 1 1.5-1.5h5l2.6 3H20a2 2 0 0 1 2 2v3M18 13v8m-4-4h8"/>,
  more: <path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="3"/>,
  sort: <path d="M4 6h12M4 11h8M4 16h5m9-6v10m-3.5-3.5L18 20l3.5-3.5"/>,
  arrow: <path strokeWidth="2.2" d="M12 20V4m-7 7 7-7 7 7"/>,
  menu: <path d="M4 6h16M4 12h16M4 18h12"/>,
  close: <path d="m6 6 12 12m0-12L6 18"/>,
  refresh: <path d="M20 10a8 8 0 1 0 0 5m0-11v6h-6"/>,
}

export function Icon({ name, size = 20 }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{icons[name]}</svg>
}

const alphabet = new Intl.Collator('zh-CN', { numeric: true, sensitivity: 'base' })

function Organizer({ action, state, busy, run, close, reveal }) {
  const { folder, chat } = action
  const [name, setName] = React.useState(folder?.name || '')
  const [destination, move] = React.useState(chat?.folder)
  const [deleting, confirmDelete] = React.useState(false)
  const label = chat ? '移动聊天' : deleting ? '删除文件夹' : folder ? '重命名文件夹' : '新建文件夹'
  async function submit(event) {
    event.preventDefault()
    const op = chat ? 'move' : deleting ? 'deleteFolder' : folder ? 'renameFolder' : 'createFolder'
    const result = await run(op, { config: state.config, name, chatId: chat?.id, folderId: chat ? destination : folder?.id })
    if (result) {
      if (chat || deleting) reveal(chat ? destination : 'default')
      close()
    }
  }
  return <form className="organizer" onSubmit={submit} onKeyDown={event => {
    if (event.key === 'Escape') { event.preventDefault(); close() }
  }}>
    <b>{label}</b>
    {chat ? <>
      <small>{chat.title}</small>
      <select aria-label="目标文件夹" autoFocus value={destination} onChange={e => move(e.target.value)}>
        {state.folders.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
      </select>
    </> : deleting ? <small>删除「{folder.name}」后，聊天将移回默认文件夹。</small>
      : <input autoFocus maxLength={40} aria-label="文件夹名称" placeholder="文件夹名称"
        value={name} onChange={e => setName(e.target.value)} />}
    <div>
      {folder && !deleting && <button type="button" className="remove" disabled={busy} onClick={() => confirmDelete(true)}>删除</button>}
      <button type="button" disabled={busy} onClick={close}>取消</button>
      <button type="submit" className={deleting ? 'remove' : 'primary'}
        disabled={busy || (chat ? destination === chat.folder : !deleting && !name.trim())}>
        {chat ? '移动' : deleting ? '确认删除' : folder ? '保存' : '创建'}
      </button>
    </div>
  </form>
}

export function Navigation({ state, selected, choose, busy, run }) {
  const [action, edit] = React.useState(null)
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
    return <button className="more" title={label} aria-label={label} disabled={busy} onClick={() => edit(value)}>
      <Icon name="more" size={17}/>
    </button>
  }
  function item(id, label, icon = '') {
    return <button key={id} type="button" disabled={busy} title={label}
      aria-current={selected === id ? 'page' : undefined} onClick={() => { edit(null); choose(id) }}>
      {icon && <Icon name={icon} />}<span>{label}</span>
    </button>
  }
  return <nav aria-label="聊天导航">
    {state.enabled && <>
      {item('', '新聊天', 'compose')}
      {item('dot', 'Dot', 'dot')}
      {item('inbox', 'Dot 收件箱', 'inbox')}
      <div className="sortbar">
        <span>{byName ? '名称 A–Z' : '最近'}</span>
        <button type="button" aria-label={byName ? '按最近时间排序' : '按名称排序'}
          title={byName ? '按最近时间排序' : '按名称排序'} onClick={() => sort(!byName)}><Icon name="sort" size={17}/></button>
        <button type="button" disabled={!state.config || busy} aria-label="新建文件夹" title="新建文件夹"
          onClick={() => edit({})}><Icon name="addFolder" size={18}/></button>
      </div>
      {action && <Organizer key={action.chat?.id || action.folder?.id || 'new'}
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
                {more('移动聊天 ' + chat.title, { chat })}
              </div>)}</div>}
          </div>
        })}
      </div>
    </>}
    <div className="settings-link">{item('setup', '连接设置', 'settings')}</div>
  </nav>
}

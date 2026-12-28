import * as React from 'react'

const icons = {
  compose: <><path d="M12 4H6a3 3 0 0 0-3 3v11a3 3 0 0 0 3 3h11a3 3 0 0 0 3-3v-6"/><path d="m9 15 1-4 8-8a2.1 2.1 0 0 1 3 3l-8 8zM17 4l3 3"/></>,
  dot: <><path d="M6.3 17.5A4.7 4.7 0 0 1 3.7 9a4.7 4.7 0 0 1 6.1-5 5.2 5.2 0 0 1 8.6 2.4 5 5 0 0 1 1 9.2 4.9 4.9 0 0 1-7 4.3 4.3 4.3 0 0 1-6.1-2.4Z"/><path d="M7.4 9.5a2.4 2.4 0 0 1 2.9-1.9M13.5 7.1a2.5 2.5 0 0 1 2.6 2.1"/></>,
  inbox: <><rect x="2.8" y="4.8" width="18.4" height="14.4" rx="3"/><path d="m4 7 8 6 8-6"/></>,
  settings: <><path d="M9.5 3.7 10 2h4l.5 1.7 2 1.2 1.8-.4 2.1 3.6-1.3 1.5v2.5l1.7 1.5-1.9 3.6-2.2-.3-2.1 1.3L14 21h-4l-.6-2.8-2.1-1.3-2.2.3-1.9-3.6 1.7-1.5V9.6L3.6 8.1l2.1-3.6 1.8.4z"/><circle cx="12" cy="11.3" r="3.1"/></>,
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

export function Navigation({ state, selected, choose, busy }) {
  const [byName, sort] = React.useState(false)
  const chats = state.chats || []
  const ordered = byName ? [...chats].sort((a, b) => alphabet.compare(a.title, b.title)) : chats
  function item(id, label, icon = '') {
    return <button key={id} type="button" disabled={busy} title={label}
      aria-current={selected === id ? 'page' : undefined} onClick={() => choose(id)}>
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
      </div>
      <div className="recents">{ordered.map(c => item(c.id, c.title))}</div>
    </>}
    <div className="settings-link">{item('setup', '连接设置', 'settings')}</div>
  </nav>
}

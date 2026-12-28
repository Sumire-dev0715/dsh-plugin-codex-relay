import * as React from 'react'

const icons = {
  trash: <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>,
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

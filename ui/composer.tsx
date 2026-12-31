import * as React from 'react'
import { Icon } from './icon'
import { ModelPicker } from './model-picker'

const image = file => ['image/png','image/jpeg','image/gif','image/webp'].includes(file.type)
const size = bytes => bytes < 1024 ? bytes + ' B' : bytes < 1048576 ? Math.ceil(bytes / 1024) + ' KB' : (bytes / 1048576).toFixed(1) + ' MB'

export async function packFiles(files) {
  return Promise.all(files.map(file => new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve({ name: file.name, type: file.type, data: reader.result.split(',')[1] })
    reader.onerror = () => reject(Error('读取附件失败，请重新选择'))
    reader.readAsDataURL(file)
  })))
}

export function SentFiles({ files }) {
  return files?.length ? <div className="sent-files">{files.map((file, i) =>
    <small key={i}><Icon name="file" size={15}/>{file.name} · {size(file.size)} · {file.mail ? '邮件' : 'Tailscale'}</small>)}</div> : null
}

function Thumbnail({ file }) {
  const [url, set] = React.useState('')
  React.useEffect(() => {
    const src = URL.createObjectURL(file)
    set(src)
    return () => URL.revokeObjectURL(src)
  }, [file])
  return url && <img src={url} alt={file.name}/>
}

export function Composer({ draft, edit, busy, blocked, waiting, submit, action, direct = false, web = false, destination }) {
  const area = React.useRef(null)
  const upload = React.useRef(null)
  const [error, warn] = React.useState('')
  const [dragging, drag] = React.useState(false)
  const { files = [], emailImages = false } = draft
  const disabled = !!blocked || !!waiting || busy || (!draft.text.trim() && !files.length)
  function keyDown(event) {
    if (event.key !== 'Enter') return
    event.stopPropagation()
    if (event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return
    event.preventDefault()
    if (!disabled && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey) submit()
  }
  const mailTip = '使用邮件发送图片：' + (emailImages ? '开' : '关')
  React.useLayoutEffect(() => {
    const el = area.current
    let width = 0
    function fit() {
      width = el.clientWidth
      el.style.height = 'auto'
      el.style.height = (el.scrollHeight + 1) + 'px'
    }
    fit()
    const observer = new ResizeObserver(() => { if (el.clientWidth !== width) fit() })
    observer.observe(el)
    return () => observer.disconnect()
  }, [draft.text])

  function add(incoming) {
    if (busy || !incoming.length) return
    const next = [...files, ...incoming]
    if (next.some(f => !f.size)) return warn('无法添加空文件或文件夹')
    if (next.length > 10 || next.reduce((n, f) => n + f.size, 0) > 10 * 1024 * 1024)
      return warn('每条消息最多 10 个附件，合计不超过 10 MiB')
    warn('')
    edit({ files: next })
    area.current.focus()
  }

  return <>
    {(error || blocked) && <small className="composer-alert">{error || blocked}</small>}
    <footer className={dragging ? 'dragging' : ''}
      onDragOver={e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); drag(true) } }}
      onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget)) drag(false) }}
      onDrop={e => { e.preventDefault(); drag(false); add(e.dataTransfer.files) }}>
      {!!files.length && <div className="attachments">
        {files.map((file, i) => {
          const route = direct || (!web && image(file) && emailImages) ? '邮件' : 'Tailscale'
          return <div key={i} className="attachment" title={file.name + ' · ' + size(file.size) + ' · ' + route}>
            {image(file) ? <Thumbnail file={file}/> : <><Icon name="file" size={24}/><div><span>{file.name}</span><small>{size(file.size)}</small></div></>}
            <span className="route">{route}</span>
            <button type="button" disabled={busy} aria-label={'移除 ' + file.name}
              onClick={() => { warn(''); edit({ files: files.filter((_, j) => j !== i) }) }}><Icon name="close" size={13}/></button>
          </div>
        })}
      </div>}
      <textarea rows={1} onKeyDown={keyDown} title="Enter 发送，Shift+Enter 换行" ref={area} aria-label={direct ? '给 Dot 发邮件' : '输入任务'} value={draft.text}
        placeholder={direct ? '给 Dot 发邮件' : '给 Codex 发送消息'} disabled={busy} maxLength={16000}
        onPaste={e => { if (e.clipboardData.files.length) { e.preventDefault(); add(e.clipboardData.files) } }}
        onChange={e => edit({ text: e.target.value })}/>
      <div className="toolbar">
        <input type="file" hidden multiple ref={upload} onChange={e => { add(e.target.files); e.target.value = '' }}/>
        <button className="tool" aria-label="添加附件" title="添加图片或文件" disabled={busy}
          onClick={() => upload.current.click()}><Icon name="plus" size={22}/></button>
        {web ? <small className="direct-to">使用网页模型</small> : direct ? <small className="direct-to">{destination}</small> : <>
          <button type="button" className="tool email-images" data-hint={mailTip} aria-label={mailTip}
            aria-pressed={emailImages} disabled={busy} onClick={() => edit({ emailImages: !emailImages })}>
            <Icon name="inbox"/>
          </button>
          <ModelPicker {...{ draft, edit, busy }}/>
        </>}
        <button disabled={disabled} className="submit"
          onClick={submit} aria-label={action} title={action}><Icon name="arrow"/></button>
      </div>
    </footer>
  </>
}

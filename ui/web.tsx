import * as React from 'react'

export const devices = { edge: '本机 Edge', linux: '本机 Linux Chrome', ssh: 'VPS · SSH', vps: 'VPS · Tailscale' }

export function WebSettings({ state, run, busy }) {
  const [check, set] = React.useState(null)
  const { device, config } = state
  async function inspect(op) {
    set(null)
    set(await run(op, { device, config }))
  }
  return <div className="setup web-settings">
    <h3>ChatGPT 网页（预览）</h3>
    <p>选择浏览器后，从「新聊天」绑定已打开的会话。切换设备保留本机记录和绑定。</p>
    <div className="inline">
      {Object.entries({ ...devices, '': '停用网页' }).map(([id, label]) =>
        <button key={id} disabled={busy || id === device} aria-pressed={id === device}
          onClick={() => run('setBrowser', { device: id })}>{label}</button>)}
    </div>
    {device === 'edge' && <p>需要 WSL 和 ChatGPT 窗口插件。请将 ChatGPT 放在单独的 Edge 窗口，保持可见。</p>}
    {device === 'linux' && <>
      <p>在本机图形桌面打开专用 Chrome，登录后只留一个 ChatGPT 标签。切换设备会关闭此窗口。</p>
      <button disabled={busy} onClick={() => inspect('webOpen')}>启动 Linux Chrome</button>
    </>}
    {device === 'ssh' && <p>复用本机 SSH 别名 dsh-browser，首次需核验主机指纹。请在 VPS 图形桌面启动浏览器服务并登录 ChatGPT。无需让 VPS 加入 Tailscale。</p>}
    {device === 'vps' && <p>请在 VPS 的专用 Chrome 中登录，并在本机配置 ~/.config/dsh-dot-bridge/vps.json。连接使用 Tailscale 私网 HTTPS。</p>}
    {device && <>
      <div className="inline">
        <button disabled={busy} onClick={() => inspect('webInspect')}>检查连接</button>
        <button disabled={busy} onClick={() => inspect('webComposer')}>查看输入栏</button>
      </div>
      {check?.page && <p role="status">{check.home ? '首页' : '会话 ' + check.page} · {check.blank ? '输入栏为空' : '已有草稿'} · {check.busy ? '正在运行' : '空闲'}</p>}
      {check?.jpeg && <img alt="网页输入栏" src={'data:image/jpeg;base64,' + check.jpeg}/>}
      <small>只在你操作时检查网页。模型和推理设置沿用网页选择。启用 Tailscale 回传后，Codex 需能访问已授权的本机项目。</small>
    </>}
  </div>
}

export function WebBinding({ chat, state, busy, run }) {
  const [name, rename] = React.useState('')
  const [check, set] = React.useState(null)
  const { device, config, scope } = state
  const args = { device, config, grant: scope?.id, chatId: chat?.id }
  async function inspect() {
    set(null)
    set(await run('webInspect', args))
  }
  return <div className="web-bind">
    {!chat && <label>聊天名称<input maxLength={80} placeholder="例如，项目开发" value={name} onChange={e => rename(e.target.value)}/></label>}
    <div className="inline">
      <button disabled={busy} onClick={inspect}>识别当前网页</button>
      {check && !check.home && <button className="primary" disabled={busy || (!chat && !name.trim())}
        onClick={() => run('webBind', { ...args, page: check.page, title: name.trim() })}>绑定当前网页</button>}
    </div>
    <small>{check?.home ? '请先在网页中打开一个已有会话' : check?.page ? '会话 ' + check.page :
      chat ? '仅可绑定 Dot 已确认的同一任务' : '先在 ' + devices[device] + ' 打开要继续的 ChatGPT 会话'}</small>
  </div>
}

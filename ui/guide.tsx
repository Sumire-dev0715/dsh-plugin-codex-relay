import * as React from 'react'
import { health, setupPrompt } from '../src/cloud.js'

declare const RELAY_SETUP: string

const copyKey = 'clip.exe < "$HOME/.config/dsh-remote-tools/access.key"'
const urlPattern = /^https:\/\/[a-z\d-]+\.[a-z\d-]+\.ts\.net$/i

function Copy({ text, children }: { text: string; children: React.ReactNode }) {
  const [result, set] = React.useState('')
  React.useEffect(() => {
    if (!result) return
    const timer = setTimeout(() => set(''), 2500)
    return () => clearTimeout(timer)
  }, [result])
  return <button type="button" disabled={!text} onClick={async () => {
    try { await navigator.clipboard.writeText(text); set('已复制') }
    catch { set('请手动复制') }
  }}>{result || children}</button>
}

export function Guide() {
  const [automatic, choose] = React.useState(false)
  const [input, edit] = React.useState('')
  const url = input.trim().replace(/\/$/, '')
  const valid = urlPattern.test(url)
  const snippet = automatic ? setupPrompt(RELAY_SETUP) : RELAY_SETUP
  return <details className="relay-guide">
    <summary>首次连接 · 配置 Codex 云环境</summary>
    <section>
      <style>{`
        .relay-guide{padding:12px 0}
        .relay-guide summary{cursor:pointer;font-weight:600}
        .relay-guide summary:hover{color:#5681eb}
        .relay-guide button[aria-pressed=true]{background:#245bce;color:white}
        .relay-guide code{overflow-wrap:anywhere}
        .relay-guide textarea{font:12px/1.55 monospace!important;resize:vertical}
      `}</style>
      <div className="row">
        <button aria-pressed={!automatic} onClick={() => choose(false)}>手动配置</button>
        <button aria-pressed={automatic} onClick={() => choose(true)}>交给 Dot · 待验证</button>
      </div>
      <b>1　准备云端客户端</b>
      {automatic
        ? <small>将提示词发给 Dot。自动配置能力待验证，无法完成时请切回手动配置。地址和密钥由你本人在云环境填写。</small>
        : <small>把片段追加到安装脚本末尾，保留原有内容和启动技能。需能访问 raw.githubusercontent.com。</small>}
      <textarea readOnly aria-label={automatic ? 'Dot 配置提示词' : '安装脚本'} rows={5} value={snippet} />
      <div><Copy text={snippet}>{automatic ? '复制 Dot 提示词' : '复制安装脚本'}</Copy></div>
      <b>2　连接 Tailscale</b>
      <small>本机和云环境加入同一私有网络。用 Serve 将 HTTPS 443 转到 127.0.0.1:18765。保留已有路由，不要转发 DSH Web 或使用 Funnel。</small>
      <div className="row"><code>DSH_REMOTE_URL</code><Copy text="DSH_REMOTE_URL">复制变量名</Copy></div>
      <div className="row">
        <label>环境变量值<input aria-label="Tailscale HTTPS 地址" value={input}
          onChange={e => edit(e.target.value)} placeholder="https://机器名.网络名.ts.net" /></label>
        <Copy text={valid ? url : ''}>复制地址</Copy>
      </div>
      {input && !valid && <small>请粘贴 Serve 的完整 HTTPS 地址，不含端口和路径。</small>}
      <b>3　设置 HTTP 密钥</b>
      <div className="row"><code>DSH_REMOTE_KEY</code><Copy text="DSH_REMOTE_KEY">复制密钥名</Copy></div>
      <small>限制为 {valid ? url : '你的 Serve 主机'}，可选时再限定 POST /v1/。在本机 WSL 运行下方命令，将剪贴板内容直接粘贴到 HTTP 密钥框。不要粘贴给 Dot。</small>
      <div className="row"><code>{copyKey}</code><Copy text={copyKey}>复制 WSL 命令</Copy></div>
      <b>4　验证连接</b>
      <small>发布环境配置，在本机授权临时项目。新开云任务执行下方命令，确认版本和有效期。</small>
      <div className="row"><code>{health}</code><Copy text={health}>复制检查命令</Copy></div>
    </section>
  </details>
}

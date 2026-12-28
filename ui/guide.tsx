import * as React from 'react'
import { repository, tag, prepare } from '../src/cloud.js'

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
  const [input, edit] = React.useState('')
  const url = input.trim().replace(/\/$/, '')
  const valid = urlPattern.test(url)
  return <details className="relay-guide">
    <summary>首次连接 · 配置 Codex 云环境</summary>
    <section>
      <style>{`
        .relay-guide{padding:12px 0}
        .relay-guide summary{cursor:pointer;font-weight:600}
        .relay-guide summary:hover{color:#5681eb}
        .relay-guide code{overflow-wrap:anywhere}
      `}</style>
      <b>1　工具仓库</b>
      <small>新聊天会请 Dot 指定 {repository}。Codex 从 {tag} 获取客户端并校验，无需编辑云环境脚本。</small>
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
      <small>授权临时项目后，点「新聊天 → 填入连接测试」并发送。也可复制检查要求，直接在 Codex 云任务中使用。</small>
      <div><Copy text={prepare + '\n只检查连接，回复版本和授权有效期，不读写本机项目文件。'}>复制检查要求</Copy></div>
    </section>
  </details>
}

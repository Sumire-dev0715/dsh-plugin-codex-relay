import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { setupScript, setupPrompt, health } from '../src/cloud.js'

const { name, version } = JSON.parse(readFileSync('package.json', 'utf8'))
const digest = createHash('sha256').update(readFileSync('skills/dsh-remote-tools/client.py')).digest('hex')
await build({
  entryPoints: ['ui/panel.tsx'],
  bundle: true,
  platform: 'browser',
  format: 'cjs',
  target: 'es2022',
  charset: 'utf8',
  external: ['react'],
  define: { RELAY_SETUP: JSON.stringify(setupScript(version, digest)), RELAY_VERSION: JSON.stringify(version) },
  banner: { js: `window.__ModuleLoader__.load({id:${JSON.stringify(name)},factory:require=>{const module={exports:{}};const exports=module.exports;` },
  footer: { js: 'return module.exports}});' },
  outfile: 'dist/client.js',
})

const setup = setupScript(version, digest)
writeFileSync('docs/CLOUD.md', [
  '# 配置 Codex 云环境',
  '以下内容与插件向导一致。任选一种方式，保留原有安装步骤和启动技能。',
  '## 手动追加安装片段',
  '客户端固定到发布标签，下载后先验证 SHA-256。需要 Python 3 和 raw.githubusercontent.com 访问权限。',
  '```bash\n' + setup + '\n```',
  '本人按[安装指南](../INSTALL.md)连接 Tailscale，设置地址和 HTTP 密钥，发布后新开任务验证。',
  '```bash\n' + health + '\n```',
  '## 交给 Dot（待验证）',
  '把以下整段发给 Dot。自动管理云环境和不绑定仓库的方式均待实测。遇到权限或仓库选择限制时，请手动配置。',
  '```text\n' + setupPrompt(setup) + '\n```',
].join('\n\n') + '\n')

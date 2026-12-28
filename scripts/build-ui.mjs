import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { digest, file, prepare, tag } from '../src/cloud.js'

const { name, version } = JSON.parse(readFileSync('package.json', 'utf8'))
if (tag !== 'v' + version || createHash('sha256').update(readFileSync(file)).digest('hex') !== digest)
  throw Error('Update the pinned release and client digest in src/cloud.js')
await build({
  entryPoints: ['ui/index.tsx'],
  bundle: true,
  platform: 'browser',
  format: 'cjs',
  target: 'es2022',
  charset: 'utf8',
  external: ['react'],
  define: { RELAY_VERSION: JSON.stringify(version) },
  banner: { js: `window.__ModuleLoader__.load({id:${JSON.stringify(name)},factory:require=>{const module={exports:{}};const exports=module.exports;` },
  footer: { js: 'return module.exports}});' },
  outfile: 'dist/client.js',
})

writeFileSync('docs/CLOUD.md', [
  '# Codex 云端客户端',
  '新聊天会请 Dot 指定公开工具仓库。Codex 按下面的指令获取客户端，追问时先复用已校验的文件。无需编辑云环境安装脚本。',
  '先按[连接指南](../INSTALL.md)配置 Tailscale、地址和 HTTP 密钥。需有 Python 3 和仓库文件读取权限，直接下载时需能访问 raw.githubusercontent.com。',
  '## 手动检查',
  '在已授权的云任务中可以直接发送以下文字。只检查连接时请要求任务返回版本和有效期，不读写本机项目。',
  '```text\n' + prepare + '\n```',
].join('\n\n') + '\n')

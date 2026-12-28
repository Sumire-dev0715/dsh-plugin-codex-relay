#!/usr/bin/env bash
# Local, versioned artifacts keep private Git credentials out of pnpm manifests.
set -euo pipefail
umask 077
export PATH="$HOME/.local/bin:$PATH"
cd "$(dirname "$0")/.."
for cmd in dsh node pnpm git; do command -v "$cmd" >/dev/null || { echo "缺少 $cmd" >&2; exit 1; }; done
profile=web
version=$(dsh --version)
if ! grep -Fxq -- "$version" scripts/tested-dsh.txt; then
  echo "当前 DSH $version 尚未通过本版插件的兼容测试。" >&2
fi
folder="$HOME/.local/share/dsh-remote-tools"
mkdir -p "$folder"
ref=$(git rev-parse --verify 'HEAD^{commit}')
file="$folder/dsh-plugin-codex-relay-$ref.tgz"
git cat-file -e "$ref:dist/index.js"
git archive --prefix=package/ --format=tar.gz --output="$file.tmp" "$ref" package.json cordis.patch.yml dist
mv "$file.tmp" "$file"
node dist/ctl.js off
dsh plugin --profile "$profile" add "file:$file"
# Remove only the old web packages after the new package has installed successfully.
manifest="${DSH_HOME:-$HOME/.dsh}/profiles/$profile/package.json"
legacy=$(node --input-type=module - "$manifest" <<'JS'
import { readFileSync } from 'node:fs'
const pkg = JSON.parse(readFileSync(process.argv[2], 'utf8'))
if (!pkg.dependencies?.['dsh-plugin-codex-relay'] || !pkg.dsh?.profile?.bundles?.includes('dsh-plugin-codex-relay'))
  throw Error('未找到新插件注册记录，已保留旧版本')
for (const name of ['dsh-plugin-dot-bridge', 'dsh-plugin-remote-tools']) {
  if (pkg.dependencies[name]) console.log(name)
}
JS
)
for name in $legacy; do
  dsh plugin --profile "$profile" remove "$name"
done
node dist/ctl.js init
printf '%s\n' "$ref" >>"$folder/history"
echo "安装完成 $ref。请重启 DSH Web。远程功能保持关闭。"

#!/usr/bin/env bash
# Run after npm ci --ignore-scripts and npm run build. Include the pinned runtime
# dependency and its license so a VPS needs no package manager or DSH install.
set -euo pipefail
cd "$(dirname "$0")/.."
out=${1:?指定新压缩包的输出路径}
[[ ! -e "$out" ]] || { echo "目标文件已存在"; exit 1; }
node -e "require('node:assert/strict').equal(require('playwright-core/package.json').version,require('./package.json').dependencies['playwright-core'])"
stage=$(mktemp -d)
trap 'rm -rf -- "$stage"' EXIT
app="$stage/dsh-browser"
mkdir -p "$app/dist/dot" "$app/node_modules"
cp dist/window-server.js dist/cloud.js "$app/dist/"
cp dist/dot/{browser,core,ssh,vps}.js "$app/dist/dot/"
cp -RL node_modules/playwright-core "$app/node_modules/"
cp docs/BROWSER.md "$app/README.md"
printf '%s\n' '{"name":"dsh-browser","type":"module","private":true}' > "$app/package.json"
cat > "$app/start.sh" <<'SH'
#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
exec node dist/window-server.js ssh
SH
chmod 700 "$app/start.sh"
tar -C "$stage" -czf "$out" dsh-browser

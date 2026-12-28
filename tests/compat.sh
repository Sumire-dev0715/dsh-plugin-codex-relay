#!/usr/bin/env bash
# install.sh archives HEAD. Never mix a local build with a different plugin revision.
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ -n "$(git status --porcelain)" ]]; then
  echo "请先提交源码和 dist，安装脚本只会打包 HEAD。" >&2
  exit 1
fi
export CHROMIUM="${CHROMIUM:-/usr/bin/chromium}"
[[ -x "$CHROMIUM" ]] || { echo "请设置 CHROMIUM 可执行文件路径。" >&2; exit 1; }
export npm_config_cache="${npm_config_cache:-$(npm config get cache)}"

check_version() (
  echo "Testing DSH $1"
  lab=$(mktemp -d)
  trap 'rm -rf -- "$lab"' EXIT
  export HOME="$lab/home" DSH_HOME="$lab/home/dsh"
  mkdir "$HOME"
  touch "$HOME/.disposable-remote-test"
  if [[ -n ${RELAY_DSH_CACHE:-} ]]; then
    export PATH="$RELAY_DSH_CACHE/$1/node_modules/.bin:$PATH"
  else
    npm install --prefix "$lab/cli" --no-audit --no-fund --ignore-scripts --prefer-offline "@deepseek-ai/dsh@$1"
    export PATH="$lab/cli/node_modules/.bin:$PATH"
  fi
  [[ "$(dsh --version)" == "$1" ]]
  bash scripts/install.sh
  node tests/smoke.mjs
  node tests/panel.mjs
  node tests/dot-web.mjs
  bash scripts/uninstall.sh
  echo "Passed DSH $1"
)

# Both tests bind the same loopback ports. Keep hosts in separate profiles and run serially.
mapfile -t versions < scripts/tested-dsh.txt
for version in "${versions[@]}"; do
  check_version "$version"
done

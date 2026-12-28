#!/usr/bin/env bash
set -euo pipefail
export PATH="$HOME/.local/bin:$PATH"
cd "$(dirname "$0")/.."
node dist/ctl.js off
dsh plugin --profile web remove dsh-plugin-codex-relay
echo "请重启 DSH Web，同时撤下对应的 Serve 路由与云端密钥。本机密钥和历史未删除。"

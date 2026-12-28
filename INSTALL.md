# 安装与首次连接

## 1. 在 WSL 安装

适用 DSH Web。已测试 `0.3.0-rc.5` 和 `0.4.0-rc.1`，需要 Git、pnpm 和 Node 24.22.3 以上的 24 系列或 Node 26.13.1 以上。

用平常运行 DSH 的用户执行。已有独立版时，先结束远程任务，阅读[升级说明](UPDATE.md)。

```bash
export PATH="$HOME/.local/bin:$PATH"
mkdir -p ~/src
cd ~/src
git clone https://github.com/Sumire-dev0715/dsh-plugin-codex-relay.git
cd dsh-plugin-codex-relay
bash scripts/install.sh
```

脚本使用 Git 提交里的预编译文件。安装后手动重启 DSH Web，打开 **Dot 对话 → 连接设置 → 远程工具 → 首次连接**。如果已配置 Serve 和密钥，保留现有配置，直接更新云端安装片段。

## 2. 通过 Tailscale 连接本机

在 WSL 的插件目录创建临时项目，先只开放文件。

```bash
demo=$(mktemp -d "$HOME/relay-test-XXXXXX")
node dist/ctl.js on "$demo" --minutes=30
sleep 2
node dist/ctl.js check
```

在 Windows PowerShell 检查本机端口和现有 Serve 路由。未带密钥应收到 **401**。

```powershell
curl.exe -s -o NUL -w "%{http_code}" -X POST http://127.0.0.1:18765/v1/health
tailscale serve status
```

仅当 HTTPS 443 根路径空闲且已限制允许访问的设备时，执行以下命令。保留其他服务。不要转发 DSH Web 的 3080 端口，也不要启用 Funnel。

```powershell
tailscale serve --bg --https=443 http://127.0.0.1:18765
```

记下 Serve 给出的完整 HTTPS 地址。让 Codex 云环境通过 Tailscale 访问这台设备。

## 3. 配置 Codex 云环境

将[安装片段](docs/CLOUD.md)追加到原安装脚本末尾。保留启动技能和现有仓库。下载客户端无需 Fork。自定义云环境能否完全不关联仓库仍待验证。

| 名称 | 类型 | 配置方法 |
| --- | --- | --- |
| `DSH_REMOTE_URL` | 环境变量 | 填 Serve 地址，如 `https://machine.example.ts.net`，不加路径和端口。 |
| `DSH_REMOTE_KEY` | HTTP 密钥 | 填本机原始密钥，不加 Bearer。仅限该 HTTPS 主机，可选时再限 POST 和 `/v1/`。 |

本人在 WSL 执行 `clip.exe < "$HOME/.config/dsh-remote-tools/access.key"`，将剪贴板内容直接贴进 HTTP 密钥框。不要发给 Dot、写入脚本或设为普通环境变量。

## 4. 验证

保存并发布环境配置。在该环境新开任务执行下方命令。核对版本和授权有效期，测试结束后在本机执行 `node dist/ctl.js off`。

```bash
python3 -I /workspace/.dsh-codex-relay/client.py health
```

- 找不到客户端时，检查安装日志、版本和下载域名。
- 401 检查密钥及主机范围，403 检查授权，502 检查 WSL、授权时间和 Serve。
- 只用远程工具时到此即可。需要从 DSH 发起任务再[启用 Dot](docs/DOT.md)。

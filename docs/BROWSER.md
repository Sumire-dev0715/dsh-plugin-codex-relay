# 从本机 DSH 继续网页会话（预览）

本机 DSH 插件通过 SSH 让 VPS 的专用 Chrome 操作已登录的 ChatGPT 页面。Codex 仍在原云端会话执行任务，项目权限和回传使用已有的云端到本机 Tailscale 连接。VPS 无需加入 Tailscale，也无需安装 DSH。仅在账号及服务支持的环境和地区使用，按网页提示完成登录和验证。

## 准备浏览器包

使用与本机插件相同版本的 Relay 仓库。在本机仓库根目录执行下列命令，然后将生成的 `dsh-browser.tgz` 复制到 VPS 用户家目录。浏览器包包含运行依赖。打包需要 Node.js 和 npm，VPS 无需下载 npm 包。

```bash
npm ci --ignore-scripts
bash scripts/package-browser.sh "$HOME/dsh-browser.tgz"
```

## 最简部署

1. VPS 使用有图形桌面的 Linux、普通用户、Node.js 24 和带沙箱的 Chrome 或 Chromium。使用安全的远程桌面进入该用户会话。浏览器配置放在该用户的私有目录，VPS 管理员对机器有控制权，请选择可信的主机。首次部署时，确认目标目录不存在，执行以下命令。

```bash
mkdir -p ~/.local/share
test ! -e ~/.local/share/dsh-browser && tar -xzf ~/dsh-browser.tgz -C ~/.local/share
~/.local/share/dsh-browser/start.sh
```

2. 在弹出的专用 Chrome 里登录 ChatGPT，打开已有 Codex 会话，展开网页侧栏。保持该桌面会话、服务和浏览器运行。不要开放浏览器调试端口。如果未找到 Chrome，可在启动前设置环境变量 DSH_RELAY_CHROME，值为可执行文件的绝对路径。关闭时在服务终端按 Ctrl+C。Chrome 关闭后需重启服务。
3. 在运行 DSH 的系统中配置 OpenSSH 别名 dsh-browser。例如 Windows 上的 DSH 运行在 WSL，就编辑 WSL 的 ~/.ssh/config。可将该别名加入已有的 Host 行，复用 SSH 登录配置。首次连接时通过 VPS 管理面板确认主机指纹，之后需要可用的密钥认证。插件不读取私钥、登录密码或浏览器 Cookie。

```sshconfig
Host dsh-browser
  HostName vps.example.org
  User browser
  IdentityFile ~/.ssh/id_ed25519
  IdentitiesOnly yes
```

建议专用 SSH 密钥。在 VPS 该用户的 authorized_keys 中可给这把公钥加以下前缀，只允许执行固定的浏览器转发脚本。按实际 Node 路径和用户目录修改。不要修改原有管理员的登录密钥。SSH 非交互会话也需能找到 node。

```text
restrict,command="/usr/bin/node /home/browser/.local/share/dsh-browser/dist/window-server.js request"
```

4. 本机使用 Relay 0.9.0 或更高版本。已安装旧版时先备份本机配置和历史，按安装指南升级并重启 DSH，重新授权项目。进入 **Dot 对话 → 连接设置 → 网页连接 → VPS · SSH → 检查连接**。SSH 模式只使用 VPS 上权限受限的本地套接字，不需复制服务密钥。仅在用户操作时通过 SSH 请求状态、输入栏截图、切换或提交。SSH 不开放任意 URL、远程浏览器调试或命令输入框。

## 绑定与发送

- 选择 **新聊天**，输入本机名称，点 **识别当前网页**，核对当前浏览器会话后选择 **绑定当前网页**。首页不能绑定。本机不会导入网页历史。要续接已有 Dot 任务，请从原聊天切换到网页通道，核对任务 ID 一致后再绑定。网页路径标识不一致时会拒绝绑定。
- 在原列表选择聊天，点 **切到此会话**，或直接发送。自动切换要求目标在网页侧栏可见且没有草稿。检测到任务运行中会确认是否发送引导。发送失败或状态不明先检查网页，插件不会自动重试或转寄 Gmail。网页已点击只表示浏览器发出了点击。
- 开启 **Tailscale 回传及附件** 会把云端客户端校验和本轮回传说明附在消息中。需使用已配置该连接的 Codex 云环境，按原授权访问本机。回复在云端成功执行回传后显示，附件遵循原有临时取件规则。没有授权或关闭回传时只发原文，在原网页查看回复。不会自动提取网页回答。模型和推理选项沿用网页设置。
- 原 Dot 聊天可手动选择 **Gmail 与 Dot** 继续，用原有方式新建邮件任务也仍可用。单独绑定的网页没有 Dot 的任务归属，不能借邮件续接。删除本机聊天不删除网页对话。按原设置分别保存账号历史，首次配置邮件时原有网页聊天归入该配置。
- 浏览器切换保留本机绑定，目标设备必须能打开相同路径。切换设备会关闭本机专用 Linux Chrome。使用 **本机 Edge** 需要 WSL 和 dsh-plugin-chatgpt 窗口插件 0.1.0。服务运行期间请勿同时编辑该窗口。页面结构和按钮文案可能变化，遇到识别错误请直接在原网页处理。

## 可选私网模式

已有 VPS Tailscale 时，可改用 `node dist/window-server.js start` 从浏览器包目录启动，服务仅监听 127.0.0.1 的 18827 端口。核对现有 Serve 路由和访问规则后，用未占用的私网 HTTPS 路由转发至该端口，例如 `tailscale serve --bg --https=8443 http://127.0.0.1:18827`。不要使用 Funnel 或公开反代。仅授权你的本机访问。

把 VPS 的 ~/.config/dsh-browser/browser.key 通过可信通道配置到本机 ~/.config/dsh-dot-bridge/vps.json，目录权限 700，文件权限 600。不要发到聊天中。在网页连接中选择 **VPS · Tailscale**。

```json
{"url":"https://machine.example.ts.net:8443","key":"替换为独立服务密钥"}
```

## 开发验证

在开发仓库构建后，执行 `bash scripts/package-browser.sh /tmp/dsh-browser.tgz` 制作仅含所需运行时代码和 Playwright Core 的浏览器包。使用 `node tests/linux-web.mjs` 测试 Chromium 的本地模拟页。安装 OpenSSH 客户端和服务端后，设置 `RELAY_TEST_SSH=1` 再运行该测试或双版本兼容测试，可启用仅监听回环的临时 SSH 测试服务。测试不登录个人账号。

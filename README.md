# DSH Codex Relay

让 Codex Cloud 通过 Tailscale 操作你在 DSH 里授权的本机项目。也可以从 DSH 侧栏发起任务，直接查看 Codex 回传和 Dot 来信。

## 开始使用

1. 在运行 DSH Web 的 WSL 里安装，重启 DSH。首次安装和升级后远程授权都处于关闭状态。
2. 打开 **Dot 对话 → 连接设置 → 远程工具 → 首次连接**，配置 Tailscale、地址和 HTTP 密钥。无需修改云环境脚本或启动技能。
3. 选择项目和权限，按需设置分钟数或勾选 **持续授权**，再开启授权。持续授权在重启 DSH、重载插件或主动断开后失效。在新云任务里检查连接。

[安装指南](INSTALL.md) · [更新与回退](UPDATE.md) · [授权和命令日志](docs/WEB.md) · [安全说明](docs/SECURITY.md)

## 继续已有网页会话（预览）

在 **连接设置 → 网页连接** 选本机 Edge、Linux Chrome 或 VPS。推荐通过 SSH 连接 VPS，保留云端到本机的 Tailscale 回传。详见[网页会话与 SSH 部署](docs/BROWSER.md)。

## 从 DSH 发起任务（可选）

在 **连接设置 → Gmail 与 Dot** 启用 Dot，连接 Gmail，确认 Google 账号、Dot 邮箱和云环境。选 **新聊天** 创建 Codex 任务，或选 **Dot** 直接发邮件。未关联的来信仍可在收件箱查看。

每个 Gmail 聊天对应一个由 Dot 创建的 Codex 对话，追问自动回到同一对话。新聊天进入默认文件夹，可在侧栏分类，文件夹信息仅保存在本机。

在输入框粘贴截图或拖入文件。Codex 默认通过 Tailscale 取件，点亮信封可让本次图片随邮件发送。

[配置 Gmail 与附件](docs/DOT.md) · [云端如何获取客户端](docs/CLOUD.md)

## 日常操作

长命令约 5 秒后返回任务编号。用 `jobs` 找回任务，`poll` 续读日志，`cancel` 请求停止。命令运行时仍可检查连接。授权变更、到期或重启会清空命令记录。

网页里的三档权限都允许 Bash。只想开放文件时，在本机仓库目录使用以下命令，省略 `--permission`。

```bash
node dist/ctl.js on ~/projects/demo --minutes=30
node dist/ctl.js check
node dist/ctl.js off
```

[客户端用法](skills/dsh-remote-tools/SKILL.md) · [权限范围](docs/REMOTE-SESSION.md) · [开发与测试](docs/DEVELOPMENT.md)

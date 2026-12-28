# DSH Codex Relay

让 Codex Cloud 通过 Tailscale 操作你在 DSH 里授权的本机项目。也可以从 DSH 侧栏发起任务，直接查看 Codex 回传和 Dot 来信。

## 开始使用

1. 在运行 DSH Web 的 WSL 里安装，重启 DSH。首次安装和升级后远程授权都处于关闭状态。
2. 打开 **Dot 对话 → 连接设置 → 远程工具 → 首次连接**，配置 Tailscale 和 Codex 云环境。无需修改启动技能。
3. 选择项目、权限和时长，开启授权。在新云任务里检查连接。

[安装指南](INSTALL.md) · [更新与回退](UPDATE.md) · [授权和命令日志](docs/WEB.md) · [安全说明](docs/SECURITY.md)

## 从 DSH 发起任务（可选）

在 **连接设置 → Gmail 与 Dot** 启用 Dot，连接 Gmail，确认 Google 账号、Dot 邮箱和云环境。首条消息新建任务，追问沿用同一对话。来信无法关联时仍可在收件箱查看。

[配置 Gmail](docs/DOT.md) · [云端安装脚本和 Dot 提示词（自动配置待验证）](docs/CLOUD.md)

## 日常操作

长命令约 5 秒后返回任务编号。用 `jobs` 找回任务，`poll` 续读日志，`cancel` 请求停止。命令运行时仍可检查连接。授权变更、到期或重启会清空命令记录。

网页里的三档权限都允许 Bash。只想开放文件时，在本机仓库目录使用以下命令，省略 `--permission`。

```bash
node dist/ctl.js on ~/projects/demo --minutes=30
node dist/ctl.js check
node dist/ctl.js off
```

[客户端用法](skills/dsh-remote-tools/SKILL.md) · [权限范围](docs/REMOTE-SESSION.md) · [开发与测试](docs/DEVELOPMENT.md)

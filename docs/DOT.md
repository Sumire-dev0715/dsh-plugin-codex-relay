# 从 DSH 使用 Dot

直接给 Dot 发邮件只需连接 Gmail。使用 Codex 任务还需[配置远程连接](../INSTALL.md)并授权本机项目。

## 连接 Gmail

1. 在 [Google Cloud](https://console.cloud.google.com/) 启用 Gmail API。配置同意屏幕和测试用户，申请 `gmail.send` 和 `gmail.readonly`，创建桌面应用 OAuth 客户端。
2. 将下载的 JSON 放入 WSL 的 `~/.config/dsh-dot-bridge/google.json`。目录权限设为 700，文件权限设为 600。不要提交到仓库。
3. 在侧栏点 **Dot 对话 → 连接设置 → Gmail 与 Dot**，启用 Dot 后点 **连接 Gmail**。选择 Dot 认可的 Google 账号，核对自动识别的邮箱，填写 Dot 邮箱和云环境，确认保存。

## 选择聊天方式

- **新聊天**　发出首条消息后，Dot 在指定环境创建 Codex 任务。每轮先[获取并校验客户端](CLOUD.md)，再检查授权，通过 Tailscale 回传结果。
- **Dot**　每次发一封普通邮件，只发送输入的正文。回复会显示在这里，不附加 Codex 任务指令。
- **最近**　按最近发信时间排列 Codex 对话。点排序图标可切换为名称顺序。追问按原任务名续接，也能指定 ID、名称或链接。

## 模型与推理

展开输入框下方的选项，填写模型名称或选择推理强度。可选 Low、Medium、High、XHigh、Max、Ultra。指定 GPT-6.3 Astra 时还可选 Persistent。

同一对话保留上次选择，新聊天默认不指定。插件通过邮件请 Dot 设置，以实际回信为准。不会改变本机 Agent 的模型。

## 来信与回传

面板打开时，每 3 秒检查本机结果，每分钟检查 Dot 来信。首次查询近 7 天，之后补查。收件箱显示最近 100 封，包括未能关联的邮件。发送未确认时先检查 Gmail 已发送邮件，避免重复创建任务。

## 隐私

- Google 只读权限覆盖整个邮箱。插件只查询指定 Dot 的来信，按纯文本显示。任务正文会交给 Google、Dot 和 Codex。
- 令牌只保留在内存。重启 DSH 后需重新连接。配置、对话和邮件在 `~/.config/dsh-dot-bridge/` 本机明文保存。
- 停用 Dot 会断开 Gmail 并停止回传，历史仍保留。需要时从 [Google 账号](https://myaccount.google.com/connections) 撤销授权。

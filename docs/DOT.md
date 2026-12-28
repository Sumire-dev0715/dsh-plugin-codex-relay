# 从 DSH 使用 Dot

先按[安装指南](../INSTALL.md)确认远程连接可用。全新安装默认关闭 Dot。

## 连接 Gmail

1. 在 [Google Cloud](https://console.cloud.google.com/) 启用 Gmail API。配置同意屏幕和测试用户，申请 `gmail.send` 和 `gmail.readonly`，创建桌面应用 OAuth 客户端。
2. 将下载的 JSON 放入 WSL 的 `~/.config/dsh-dot-bridge/google.json`。目录权限设为 700，文件权限设为 600。不要提交到仓库。
3. 在侧栏点 **Dot 对话 → 启用 Dot 对话 → 连接 Gmail**。选择 Dot 认可的 Google 账号，核对自动识别的邮箱，填写 Dot 邮箱和云环境，确认保存。
4. 授权临时项目，点 **填入连接测试**。检查内容，再点 **发送任务**。只有发送后才会发出邮件。

## 对话与收件箱

每次发一封邮件。新建对话会请 Dot 创建独立的 Codex 云任务。追问默认按原任务名续接，也可以展开更改目标，填写 ID、名称或链接。

面板打开时，每 3 秒检查本机结果，每分钟检查 Dot 来信。首次查询近 7 天，之后补查。收件箱显示最近 100 封，包括未能关联的邮件。发送未确认时先检查 Gmail 已发送邮件，避免重复创建任务。

## 隐私

- Google 只读权限覆盖整个邮箱。插件只查询指定 Dot 的来信，按纯文本显示。任务正文会交给 Google、Dot 和 Codex。
- 令牌只保留在内存。重启 DSH 后需重新连接。配置、对话和邮件在 `~/.config/dsh-dot-bridge/` 本机明文保存。
- 停用 Dot 会断开 Gmail 并停止回传，历史仍保留。需要时从 [Google 账号](https://myaccount.google.com/connections) 撤销授权。

[让 Dot 协助配置云环境（待验证）](CLOUD.md) 与日常发信相互独立。可以直接在 Dot 里粘贴提示词，无需先连接 Gmail。

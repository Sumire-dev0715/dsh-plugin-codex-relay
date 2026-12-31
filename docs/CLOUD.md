# Codex 云端客户端

新聊天会请 Dot 指定公开工具仓库。Codex 按下面的指令获取客户端，追问时先复用已校验的文件。无需编辑云环境安装脚本。

先按[连接指南](../INSTALL.md)配置 Tailscale、地址和 HTTP 密钥。需有 Python 3 和仓库文件读取权限，直接下载时需能访问 raw.githubusercontent.com。

## 手动检查

在已授权的云任务中可以直接发送以下文字。只检查连接时请要求任务返回版本和有效期，不读写本机项目。

```text
从公库 Sumire-dev0715/dsh-plugin-codex-relay 的 v0.9.0 获取 skills/dsh-remote-tools/client.py，仅用于本次云端任务。
校验 SHA-256 必须等于 a428a3a76a90bb16c0a48c2c9b9d1f5f8001e7268446ea1c631c7ddd483cfa62。先检查 /workspace/.dsh-codex-relay/client.py，匹配则复用。
否则从已检出的工具仓库取该文件，或仅下载 https://raw.githubusercontent.com/Sumire-dev0715/dsh-plugin-codex-relay/refs/tags/v0.9.0/skills/dsh-remote-tools/client.py 到临时文件。
校验通过后才可放入 /workspace/.dsh-codex-relay/client.py（按需创建目录，拒绝符号链接）。不要修改仓库或云环境配置。
下载失败或校验不符请停止并通知 Dot，禁止执行未校验的文件。验证后执行 python3 -I /workspace/.dsh-codex-relay/client.py health。
```

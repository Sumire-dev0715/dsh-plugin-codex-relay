# 构建与测试

## 单元测试

验收环境为 Linux x86_64、Node 24.22.3 和 pnpm 11.25.0。

```bash
npm ci --ignore-scripts
npm test
python3 tests/client_test.py
git diff --exit-code -- dist docs/CLOUD.md
```

## 双版本验收

先提交源码和 `dist`，保持工作树干净。准备好 DSH 沙箱、Chromium、pnpm 和 Git，留出端口 3080、18765。

```bash
npm run test:compat
```

脚本逐个安装[指定版本](../scripts/tested-dsh.txt)，为每版新建临时 HOME 和 DSH_HOME。测试结束后自动清理。模型回复和 Gmail 收发由本机模拟，测试不会使用个人账号。

- Chromium 路径默认为 `/usr/bin/chromium`，可用 `CHROMIUM` 指定。
- 设置 `DSH_LONG_TEST=1` 可把断线测试从 8 秒延长至 95 秒。
- Windows 转发和 Tailscale 路由需另行验证。

## 代码入口

| 文件 | 职责 |
| --- | --- |
| `workspace.ts` | 核对授权目录、工作区和会话实际使用的环境 |
| `server.ts` | 校验授权、限制并发、关闭服务 |
| `commands.ts` | 前台等待、请求去重、结果保留、日志游标 |
| `harness.ts` / `native-job.ts` | DSH 维护会话、跟踪和取消已转入后台的命令 |
| `panel.ts` / `ui/panel.tsx` | 本机所有者操作、显示任务和日志 |

## 接口约定

使用 [Python 客户端](../skills/dsh-remote-tools/client.py)，示例见 [Skill](../skills/dsh-remote-tools/SKILL.md)。

- `POST /v1/操作名`，Bearer 认证。请求为单个 JSON 对象，最多 128 KiB，响应最多 2 MiB。
- 文件最多 512 KiB，每次最多读 400 行。最多接收 4 项文件读写请求，按顺序执行，保护版本记录。
- 每次授权最多同时运行一条 Bash 命令。健康检查、目录、查询和取消无需等待它结束。
- `jobs` 返回最近 16 条命令。每条保留最多 65,536 个 UTF-16 单元的合并日志。`poll` 的 `next` 用作下次游标，读取不会消耗日志。

## 断线与重试

同一授权保留最近 512 个请求 ID。相同 ID 和参数返回原任务，不再执行。参数不一致返回 409。结果已淘汰但 ID 仍在时返回 410。

超出窗口、更换授权或重启后不保证去重。遇到 504 或断线，先查任务和实际文件状态。停止命令不回滚已发生的写入。

## 云端安装与 Dot

- `src/cloud.js` 生成带校验值的安装脚本及 Dot 提示词。构建同时刷新界面和 `docs/CLOUD.md`。
- `src/dot/` 管理可选邮件连接和本机对话。`ui/dot.tsx` 提供侧栏。
- 发布前用临时项目检查云端安装脚本，确认客户端与标签对应。真实 Dot 自动配置和无仓库环境单独验证。

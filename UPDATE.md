# 更新、回退与卸载

## 从 Remote Tools 或 Dot Bridge 升级

先等本机任务结束，在原 WSL 用户和原 DSH_HOME 下[安装 Relay](INSTALL.md)。脚本会撤销当前授权，注册合并版，确认成功后移除 web Profile 中两个旧插件的注册。

- 密钥和 Serve 路由继续使用。重启 DSH 后按需重新授权。
- Dot 首次打开时从 `history.sqlite` 或 `conversations.sqlite` 导入本机记录。旧文件保留，新数据写入 `relay.sqlite`。回退旧版不会看到合并版新增的消息。
- 重新连接 Gmail。在新任务中[验证连接](docs/CLOUD.md)。

## 从 Relay 更新

在原仓库执行。工作树有改动时先保留，不要强制覆盖。更新前记下旧提交。

```bash
git status --short
git rev-parse HEAD
git fetch origin main --tags
git diff --stat HEAD origin/main
git merge --ff-only origin/main
bash scripts/install.sh
```

0.9.0 新增可选的[网页连接](docs/BROWSER.md)。升级前请备份本机配置和历史，保留原版安装包。网页连接默认关闭，重启后可在「连接设置」中启用。原有 Gmail 与 Dot 设置继续使用。网页绑定只保存在本机。

0.8 起取消手动关联。升级时会检查本机保存的 Dot 回信。首轮回信能确认由 Dot 创建且任务 ID 一致的聊天可以继续。无法确认的旧聊天保留供查看。升级不会补发邮件或新建任务。

重启 DSH 后按需重新授权项目。0.8.2 起可在 **连接设置 → Gmail 与 Dot** 登录前勾选 [记住我](docs/DOT.md)。首次从旧版升级仍需连接一次 Gmail。0.6 起由 Codex 按任务获取客户端，已有云环境无需再追加或更新 Relay 安装片段。

## 回退或卸载

- 回退或卸载前如需清除已保存的邮箱授权，请先在 **Gmail 与 Dot** 里点 **清除保存的授权** 或 **退出登录**。卸载脚本会保留本机数据。
- 暂停授权用 `node dist/ctl.js off`。
- 回退到旧版 Relay 时，用 `git worktree add --detach ../relay-previous 旧提交号`，到新目录运行安装脚本。
- 卸载用 `bash scripts/uninstall.sh`，重启 DSH。回到独立版时再用原安装包重装。卸载不会清除本机配置或历史。
- 不再使用时，撤下本插件专用的 Serve 路由和云端凭据，撤销 Gmail 授权。保留其他服务的路由。

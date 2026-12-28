# 更新、回退与卸载

## 从 Remote Tools 或 Dot Bridge 升级

先等本机任务结束，在原 WSL 用户和原 DSH_HOME 下[安装 Relay](INSTALL.md)。脚本会撤销当前授权，注册合并版，确认成功后移除 web Profile 中两个旧插件的注册。

- 密钥和 Serve 路由继续使用。重启 DSH 后按需重新授权。
- Dot 首次打开时从 `history.sqlite` 或 `conversations.sqlite` 导入本机记录。旧文件保留，新数据写入 `relay.sqlite`。回退旧版不会看到合并版新增的消息。
- 重新连接 Gmail。更新云环境的[安装片段](docs/CLOUD.md)，并在新任务中验证。旧任务可能没有新版客户端。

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

重启 DSH，检查云端安装片段是否需要同步升级。更新环境时替换旧版 Relay 片段，保留其他安装步骤。

## 回退或卸载

- 暂停授权用 `node dist/ctl.js off`。
- 回退到旧版 Relay 时，用 `git worktree add --detach ../relay-previous 旧提交号`，到新目录运行安装脚本。
- 卸载用 `bash scripts/uninstall.sh`，重启 DSH。回到独立版时再用原安装包重装。卸载不会清除本机配置或历史。
- 不再使用时，撤下本插件专用的 Serve 路由和云端凭据，撤销 Gmail 授权。保留其他服务的路由。

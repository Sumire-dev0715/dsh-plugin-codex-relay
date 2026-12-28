# 给安装和维护本插件的 Agent

## 用户发来仓库地址要求安装

1. 在用户平时运行 DSH 的 WSL 发行版和用户下操作。读完 INSTALL.md。为当前 Shell 添加 `$HOME/.local/bin`，确认 dsh、node、pnpm、git 可用。不要自动升级 DSH、重置配置、切换用户或改桌面脚本。
2. 使用用户指定的仓库和版本。若目录已存在，检查 origin 和改动，禁止覆盖。不要索取令牌。
3. 审阅脚本并在干净的 Git 工作树执行 `bash scripts/install.sh`。它只把 HEAD 的已编译文件归档给 web Profile。无须 npm install、编译源码或放宽 pnpm 全局构建策略。
4. 按 INSTALL.md 检查 web Profile 中的依赖与 bundle 条目。报告实际提交和安装目录。由用户重启正在使用的 DSH。没有重启就明确标记“已安装，等待重启验证”。
5. 不要在聊天里显示密钥、完整环境或 DSH 启动令牌。默认不发放项目授权，不开公网，不替用户点击授权。仅在用户明确指定项目后协助启用。保留已有 Serve 路由。

## 更新

遵循 UPDATE.md。记录旧提交，确认 Git 远端，保留所有本地配置及修改。更新后检查 bundle、提醒重启。不要通过删除 Profile 或强制更新来修复插件。

## 开发

查看 docs/DEVELOPMENT.md。改 TypeScript 后重建 dist 并一起提交。先运行单元测试，再在全新、隔离的 HOME 和 DSH_HOME 测试。不要对真实项目运行集成测试。

允许远程调用者通过已授权的独立 DSH 会话执行命令。复用 DSH 的权限预设、工具执行和沙箱机制，遵循[远程会话设计](docs/REMOTE-SESSION.md)。不要绕过 DSH 直接启动宿主 Shell。禁止让远端任意指定工具名或浏览器网址，禁止从网页读取凭据或自动放宽权限。

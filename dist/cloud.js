// The build checks both the pinned tag and the packaged Python client's hash.
export const repository = 'Sumire-dev0715/dsh-plugin-codex-relay';
export const tag = 'v0.7.0';
export const digest = 'c4fd2382883a996efa7ec5a87d4507991099147f6e99437ac0425fe0afdbca49';
export const file = 'skills/dsh-remote-tools/client.py';
export const download = `https://raw.githubusercontent.com/${repository}/refs/tags/${tag}/${file}`;
export const client = '/workspace/.dsh-codex-relay/client.py';
export const health = `python3 -I ${client} health`;
export const prepare = [
    `从公库 ${repository} 的 ${tag} 获取 ${file}，仅用于本次云端任务。`,
    `校验 SHA-256 必须等于 ${digest}。先检查 ${client}，匹配则复用。`,
    `否则从已检出的工具仓库取该文件，或仅下载 ${download} 到临时文件。`,
    `校验通过后才可放入 ${client}（按需创建目录，拒绝符号链接）。不要修改仓库或云环境配置。`,
    `下载失败或校验不符请停止并通知 Dot，禁止执行未校验的文件。验证后执行 ${health}。`,
].join('\n');

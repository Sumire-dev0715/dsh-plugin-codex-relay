// The only client location used by the guide, the mail instructions and the smoke test.
export const client = '/workspace/.dsh-codex-relay/client.py';
export const health = `python3 -I ${client} health`;
export function setupScript(version, digest) {
    if (!/^\d+\.\d+\.\d+$/.test(version) || !/^[0-9a-f]{64}$/.test(digest))
        throw Error('invalid release');
    const url = `https://raw.githubusercontent.com/Sumire-dev0715/dsh-plugin-codex-relay/refs/tags/v${version}/skills/dsh-remote-tools/client.py`;
    // In a subshell so the user's shell settings and working directory are preserved.
    return `# DSH Codex Relay v${version}
(
  set -eu
  python3 -I - <<'PY_RELAY'
from hashlib import sha256
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.request import urlopen

dest = Path("${client}")
expected = "${digest}"
if dest.parent.is_symlink() or dest.is_symlink():
    raise SystemExit("Unsafe Relay client path")
dest.parent.mkdir(mode=0o700, exist_ok=True)
if not dest.exists() or sha256(dest.read_bytes()).hexdigest() != expected:
    with urlopen("${url}", timeout=30) as response:
        data = response.read(131072)
    if sha256(data).hexdigest() != expected:
        raise SystemExit("Relay client checksum mismatch")
    with NamedTemporaryFile(dir=dest.parent, delete=False) as tmp:
        tmp.write(data)
    Path(tmp.name).replace(dest)
PY_RELAY
) || exit 1`;
}
export function setupPrompt(script) {
    return [
        '请帮我配置 DSH Codex Relay。先确认你能否管理 Codex 云环境。没有权限时请告诉我需要手动完成的步骤，不要声称已配置。',
        '请先让我确认目标环境。保留原仓库、启动技能和已有配置。不要绑定额外仓库、放宽网络权限或覆盖冲突配置。',
        '将下面的安装片段追加到安装脚本末尾，如已有相同版本则跳过。需要访问 raw.githubusercontent.com。',
        script,
        '请引导我本人连接 Tailscale，并在设置里填写普通环境变量 DSH_REMOTE_URL 和仅限本机 HTTPS 主机的 HTTP 密钥 DSH_REMOTE_KEY。不要索取、读取或输出密钥。',
        '请在我确认后保存并发布环境。等我授权临时项目后，用此环境新开任务，只执行 ' + health + '，报告版本和连接状态。不修改项目，不代发任务邮件。',
    ].join('\n\n');
}

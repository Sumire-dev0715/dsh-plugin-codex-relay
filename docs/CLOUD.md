# 配置 Codex 云环境

以下内容与插件向导一致。任选一种方式，保留原有安装步骤和启动技能。

## 手动追加安装片段

客户端固定到发布标签，下载后先验证 SHA-256。需要 Python 3 和 raw.githubusercontent.com 访问权限。

```bash
# DSH Codex Relay v0.5.1
(
  set -eu
  python3 -I - <<'PY_RELAY'
from hashlib import sha256
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.request import urlopen

dest = Path("/workspace/.dsh-codex-relay/client.py")
expected = "c4fd2382883a996efa7ec5a87d4507991099147f6e99437ac0425fe0afdbca49"
if dest.parent.is_symlink() or dest.is_symlink():
    raise SystemExit("Unsafe Relay client path")
dest.parent.mkdir(mode=0o700, exist_ok=True)
if not dest.exists() or sha256(dest.read_bytes()).hexdigest() != expected:
    with urlopen("https://raw.githubusercontent.com/Sumire-dev0715/dsh-plugin-codex-relay/refs/tags/v0.5.1/skills/dsh-remote-tools/client.py", timeout=30) as response:
        data = response.read(131072)
    if sha256(data).hexdigest() != expected:
        raise SystemExit("Relay client checksum mismatch")
    with NamedTemporaryFile(dir=dest.parent, delete=False) as tmp:
        tmp.write(data)
    Path(tmp.name).replace(dest)
PY_RELAY
) || exit 1
```

本人按[安装指南](../INSTALL.md)连接 Tailscale，设置地址和 HTTP 密钥，发布后新开任务验证。

```bash
python3 -I /workspace/.dsh-codex-relay/client.py health
```

## 交给 Dot（待验证）

把以下整段发给 Dot。自动管理云环境和不绑定仓库的方式均待实测。遇到权限或仓库选择限制时，请手动配置。

```text
请帮我配置 DSH Codex Relay。先确认你能否管理 Codex 云环境。没有权限时请告诉我需要手动完成的步骤，不要声称已配置。

请先让我确认目标环境。保留原仓库、启动技能和已有配置。不要绑定额外仓库、放宽网络权限或覆盖冲突配置。

将下面的安装片段追加到安装脚本末尾，如已有相同版本则跳过。需要访问 raw.githubusercontent.com。

# DSH Codex Relay v0.5.1
(
  set -eu
  python3 -I - <<'PY_RELAY'
from hashlib import sha256
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.request import urlopen

dest = Path("/workspace/.dsh-codex-relay/client.py")
expected = "c4fd2382883a996efa7ec5a87d4507991099147f6e99437ac0425fe0afdbca49"
if dest.parent.is_symlink() or dest.is_symlink():
    raise SystemExit("Unsafe Relay client path")
dest.parent.mkdir(mode=0o700, exist_ok=True)
if not dest.exists() or sha256(dest.read_bytes()).hexdigest() != expected:
    with urlopen("https://raw.githubusercontent.com/Sumire-dev0715/dsh-plugin-codex-relay/refs/tags/v0.5.1/skills/dsh-remote-tools/client.py", timeout=30) as response:
        data = response.read(131072)
    if sha256(data).hexdigest() != expected:
        raise SystemExit("Relay client checksum mismatch")
    with NamedTemporaryFile(dir=dest.parent, delete=False) as tmp:
        tmp.write(data)
    Path(tmp.name).replace(dest)
PY_RELAY
) || exit 1

请引导我本人连接 Tailscale，并在设置里填写普通环境变量 DSH_REMOTE_URL 和仅限本机 HTTPS 主机的 HTTP 密钥 DSH_REMOTE_KEY。不要索取、读取或输出密钥。

请在我确认后保存并发布环境。等我授权临时项目后，用此环境新开任务，只执行 python3 -I /workspace/.dsh-codex-relay/client.py health，报告版本和连接状态。不修改项目，不代发任务邮件。
```

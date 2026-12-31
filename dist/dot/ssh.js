import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { request } from 'node:http';
import { ensure, Notice } from './core.js';
import { validate } from './vps.js';
const execute = promisify(execFile);
// Keep the remote command constant. Neither chat content nor a hostname can
// become shell arguments. Configuration belongs to the local OpenSSH client.
export async function sshRequest(data, executeFile = execute) {
    validate(data);
    try {
        const job = executeFile('/usr/bin/ssh', [
            '-T', '-a', '-x', '-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=yes',
            '-o', 'ClearAllForwardings=yes', '-o', 'ConnectTimeout=6', '-o', 'ConnectionAttempts=1',
            'dsh-browser', 'node "$HOME/.local/share/dsh-browser/dist/window-server.js" request',
        ], { timeout: 25000, maxBuffer: 4 * 1024 * 1024, encoding: 'utf8' });
        job.child.stdin.on('error', () => { });
        job.child.stdin.end(JSON.stringify(data));
        const { stdout } = await job;
        const result = JSON.parse(stdout);
        if (result.status === 200)
            return result.value;
        throw new Notice('VPS 浏览器未确认操作，请核对会话、登录和草稿');
    }
    catch (err) {
        if (err instanceof Notice)
            throw err;
        throw new Notice('无法连接 VPS，请检查 SSH 别名 dsh-browser、已验证的主机密钥和浏览器服务');
    }
}
// The remote SSH process reads one message from stdin and can only reach
// the private socket of its own Linux user. The service key stays on the VPS.
export async function forward(socketPath, key, input) {
    const parts = [];
    let size = 0;
    for await (const chunk of input) {
        size += chunk.length;
        ensure(size <= 98304, '请求过大');
        parts.push(chunk);
    }
    const body = Buffer.concat(parts);
    validate(JSON.parse(body.toString('utf8')));
    return new Promise((resolve, reject) => {
        const req = request({
            socketPath, path: '/v1/window', method: 'POST', signal: AbortSignal.timeout(16000),
            headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
        }, res => {
            const chunks = [];
            res.on('data', chunk => chunks.push(chunk));
            res.on('error', reject);
            res.on('end', () => {
                try {
                    resolve({ status: res.statusCode, value: JSON.parse(Buffer.concat(chunks).toString('utf8')) });
                }
                catch (err) {
                    reject(err);
                }
            });
        });
        req.on('error', reject);
        req.end(body);
    });
}

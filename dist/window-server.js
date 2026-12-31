import { homedir } from 'node:os';
import { join } from 'node:path';
import { existsSync, lstatSync, mkdirSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { browserDriver } from './dot/browser.js';
import { privateFile, windowServer } from './dot/vps.js';
import { forward } from './dot/ssh.js';
const dir = join(homedir(), '.config', 'dsh-browser');
const keyPath = join(dir, 'browser.key');
const socket = join(dir, 'browser.sock');
const mode = process.argv[2];
process.umask(0o077);
mkdirSync(dir, { recursive: true, mode: 0o700 });
const info = lstatSync(dir);
if (!info.isDirectory() || info.uid !== process.getuid() || info.mode & 0o077)
    throw Error('请核对 ~/.config/dsh-browser 属主和权限 700');
function init() {
    writeFileSync(keyPath, randomBytes(32).toString('hex'), { flag: 'wx', mode: 0o600 });
}
if (mode === 'init') {
    init();
    console.log('已创建 ~/.config/dsh-browser/browser.key。SSH 模式无需传输密钥。');
}
else if (mode === 'request') {
    try {
        const reply = await forward(socket, privateFile(keyPath), process.stdin);
        process.stdout.write(JSON.stringify(reply));
    }
    catch {
        process.exitCode = 1;
    }
}
else if (mode === 'ssh' || mode === 'start') {
    if (!existsSync(keyPath))
        init();
    const browser = browserDriver(dir);
    const server = windowServer(privateFile(keyPath), data => browser.run('linux', data));
    async function stop() { server.close(); await browser.close(); }
    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);
    server.once('error', async () => {
        await stop();
        process.exitCode = 1;
        console.error('无法启动监听，请检查是否已有服务运行。');
    });
    try {
        await browser.run('linux', { action: 'open' });
        if (mode === 'ssh')
            server.listen(socket, () => console.log('SSH 模式已就绪，仅使用用户私有套接字。请在专用 Chrome 登录。'));
        else
            server.listen(18827, '127.0.0.1', () => console.log('私网模式只监听 127.0.0.1:18827，请在专用 Chrome 登录。'));
    }
    catch {
        await stop();
        process.exitCode = 1;
        console.error('启动失败，请检查 Linux 图形桌面、Chrome 路径和浏览器沙箱。');
    }
}
else {
    console.error('node dist/window-server.js ssh|init|start|request');
    process.exitCode = 2;
}

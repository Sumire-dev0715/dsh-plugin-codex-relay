import { randomBytes, randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync, renameSync, realpathSync, unlinkSync, existsSync, lstatSync, } from 'node:fs';
import { identity, permission, port, grantFile, home, loadGrant, loadKey, Problem, keyFile, validate, check, } from './config.js';
async function main([command, arg, ...flags]) {
    process.umask(0o077);
    mkdirSync(home, { recursive: true, mode: 0o700 });
    const dir = lstatSync(home);
    check(dir.isDirectory() && !(dir.mode & 0o077) && dir.uid === process.getuid?.(), 'unsafe_config');
    function disable() {
        if (existsSync(grantFile))
            unlinkSync(grantFile);
    }
    function save(file, text) {
        const tmp = file + '.' + randomUUID();
        writeFileSync(tmp, text, { flag: 'wx', mode: 0o600 });
        renameSync(tmp, file);
    }
    switch (command) {
        case 'init':
        case 'rotate':
            if (command === 'rotate')
                disable();
            if (command === 'rotate' || !existsSync(keyFile))
                save(keyFile, randomBytes(32).toString('base64url'));
            console.log('密钥保存在 ' + keyFile + '。仅由本人复制到专用 HTTP 密钥设置，勿粘贴到聊天或版本库。');
            return;
        case 'off':
            disable();
            console.log('已撤销本机授权。');
            return;
        case 'check': {
            let key;
            try {
                key = loadGrant().key;
            }
            catch (err) {
                // Only the running Web plugin can verify a session-scoped grant.
                if (!(err instanceof Problem) || err.message !== 'session_ended')
                    throw err;
                key = loadKey();
            }
            const { request } = await import('node:http');
            const code = await new Promise((resolve, reject) => {
                const req = request({
                    hostname: '127.0.0.1',
                    port,
                    method: 'POST',
                    path: '/v1/health',
                    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
                    signal: AbortSignal.timeout(5000),
                }, (res) => {
                    res.resume();
                    resolve(res.statusCode);
                });
                req.on('error', reject);
                req.end('{}');
            });
            check(code === 200, 'local_health_' + code);
            console.log('DSH 本机接口已响应。');
            return;
        }
        case 'status':
            if (!existsSync(grantFile)) {
                console.log('off');
                return;
            }
            try {
                console.log(loadGrant().grant);
            }
            catch (err) {
                if (!(err instanceof Problem) || err.message !== 'session_ended')
                    throw err;
                console.log('持续授权仅在原插件实例中有效。请用 check 确认当前连接。');
            }
            return;
        case 'on': {
            check(existsSync(keyFile), 'run init first');
            check(arg &&
                flags.every((f) => f === '--write' || f.startsWith('--permission=') || /^--(?:minutes|site)=\d+$/.test(f) || f.startsWith('--chromium=/')), 'bad_flags');
            const value = (name) => flags
                .find((f) => f.startsWith('--' + name + '='))
                ?.split('=')
                .slice(1)
                .join('=');
            const site = value('site');
            const selected = value('permission');
            if (selected !== undefined)
                check(!flags.includes('--write') && flags.filter(f => f.startsWith('--permission=')).length === 1, 'bad_flags');
            const root = realpathSync(arg);
            const grant = validate({
                id: randomUUID(),
                root,
                identity: identity(root),
                permission: selected === undefined ? undefined : permission(selected),
                write: selected === undefined ? flags.includes('--write') : selected !== 'read-only',
                until: Date.now() + Number(value('minutes') ?? 60) * 60000,
                ...(site
                    ? { site: Number(site), chromium: realpathSync(value('chromium') ?? '/usr/bin/chromium') }
                    : {}),
            });
            save(grantFile, JSON.stringify(grant));
            console.log('授权已保存。', grant, '请在插件启动后通过 health 核实连接。');
            return;
        }
        default:
            throw Error('init | on PROJECT [--write | --permission=read-only|workspace-write|danger-full-access] [--minutes=60] [--site=5173] [--chromium=/absolute/path] | off | status | check | rotate');
    }
}
try {
    await main(process.argv.slice(2));
}
catch (e) {
    console.error(e.message);
    process.exitCode = 1;
}

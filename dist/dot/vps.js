import { createServer } from 'node:http';
import { timingSafeEqual } from 'node:crypto';
import { lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ensure, Notice } from './core.js';
const validKey = s => typeof s === 'string' && /^[0-9A-F]{20}$/.test(s);
export function validate(req) {
    const fields = { inspect: [], composer: [], switch: ['from', 'to'], submit: ['from', 'mode', 'text', 'id'] };
    ensure(req && typeof req.action === 'string' && Object.hasOwn(fields, req.action), '操作未开放');
    const args = fields[req.action];
    ensure(args.every(k => Object.hasOwn(req, k)) && Object.keys(req).length === args.length + 1, '请求参数不符');
    if (args.length)
        ensure(validKey(req.from), '来源无效');
    if (req.action === 'switch')
        ensure(validKey(req.to) && req.to !== req.from, '目标无效');
    if (req.action === 'submit') {
        ensure(typeof req.id === 'string' && /^[a-f0-9]{32}$/.test(req.id), '请求编号无效');
        ensure(['send', 'steer'].includes(req.mode) && typeof req.text === 'string' && req.text.trim() &&
            req.text.length <= 16000 && !req.text.includes('\0'), '消息无效');
    }
}
export function privateFile(file) {
    const s = lstatSync(file);
    ensure(s.isFile() && s.nlink === 1 && s.uid === process.getuid() && !(s.mode & 0o077) && s.size <= 4096, '请检查 VPS 配置，文件应由当前用户持有，权限 600');
    return readFileSync(file, 'utf8').trim();
}
export async function vpsRequest(dir, data) {
    let config;
    try {
        config = JSON.parse(privateFile(join(dir, 'vps.json')));
    }
    catch {
        throw new Notice('请检查 ~/.config/dsh-dot-bridge/vps.json 及文件权限');
    }
    const { url, key } = config || {};
    ensure(typeof url === 'string' && /^https:\/\/[a-z\d-]+\.[a-z\d-]+\.ts\.net(?::8443)?$/i.test(url) &&
        typeof key === 'string' && /^[a-f0-9]{64}$/.test(key), '请检查 VPS 的私网 HTTPS 地址和独立密钥');
    validate(data);
    const response = await fetch(url + '/v1/window', {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(20000),
        headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify(data),
    });
    ensure(response.ok, 'VPS 浏览器未确认操作（HTTP ' + response.status + '），请检查私网连接和浏览器状态');
    return response.json();
}
// Only the four UI operations above, over a private Unix socket or Tailscale Serve.
// No browser debugging socket, navigation URL, process launcher or file access.
export function windowServer(key, run) {
    ensure(typeof key === 'string' && /^[a-f0-9]{64}$/.test(key), 'VPS 密钥格式错误');
    let active = false;
    const ids = new Set();
    return createServer({ requestTimeout: 15000, headersTimeout: 10000 }, async (req, res) => {
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Content-Type', 'application/json');
        const fail = status => { res.statusCode = status; res.end('{}'); };
        const supplied = Buffer.from(req.headers.authorization || '');
        const expected = Buffer.from('Bearer ' + key);
        if (req.method !== 'POST' || req.url !== '/v1/window' || req.headers.origin || req.headers['sec-fetch-site'] ||
            req.headers['content-type'] !== 'application/json' || supplied.length !== expected.length ||
            !timingSafeEqual(supplied, expected))
            return fail(403);
        let data;
        try {
            const chunks = [];
            let n = 0;
            for await (const part of req) {
                n += part.length;
                if (n > 98304)
                    return fail(413);
                chunks.push(part);
            }
            data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
            validate(data);
        }
        catch {
            return fail(400);
        }
        if (active || ids.has(data.id))
            return fail(409);
        active = true;
        try {
            if (data.id) {
                ids.add(data.id);
                if (ids.size > 1024)
                    ids.delete(ids.values().next().value);
            }
            res.end(JSON.stringify(await run(data)));
        }
        catch {
            fail(422);
        }
        finally {
            active = false;
        }
    });
}

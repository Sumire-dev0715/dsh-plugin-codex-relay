import { attachments, transferQueue } from './attachments.js';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { existsSync, lstatSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { ensure, message, Notice, settings } from './core.js';
import { browserDriver } from './browser.js';
import { webControl } from './web.js';
import { openStore } from './store.js';
import { google } from './google.js';
import { syncMail, send } from './mail.js';
export function owner(req, peer) {
    const headers = req.headers;
    const host = headers.host || '';
    return peer?.principal?.kind === 'owner' && req.method === 'POST' &&
        headers['x-dot-bridge'] === '1' && headers['content-type'] === 'application/json' &&
        /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host) &&
        headers.origin === 'http://' + host && headers['sec-fetch-site'] === 'same-origin';
}
async function input(req) {
    const limit = req.headers['x-dot-files'] === '1' ? 15 * 1024 * 1024 : 98304;
    const chunks = [];
    let length = 0;
    for await (const part of req) {
        length += part.length;
        ensure(length <= limit, '请求过大');
        chunks.push(part);
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
export function bridge(dir, current, gmail, web = { mail: true }) {
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    const path = join(dir, 'relay.json');
    const previous = existsSync(path) ? path : join(dir, 'settings.json');
    let config;
    try {
        config = settings(JSON.parse(readFileSync(previous, 'utf8')));
    }
    catch (err) {
        if (err.code !== 'ENOENT')
            throw err;
    }
    const db = openStore(join(dir, 'relay.sqlite'), dir);
    if (!config && db.previous())
        config = settings(JSON.parse(db.previous()));
    const transfers = transferQueue();
    let syncing, sending = false;
    const account = () => JSON.stringify(config || {});
    async function control(data) {
        const scope = data.op === 'direct' ? null : current();
        const key = account();
        if (data.op === 'view') {
            if (web.mail)
                void gmail.restore?.(config?.sender);
            const status = web.mail ? gmail.status() : {};
            return {
                config, scope, ...status,
                connected: !!config && config.sender === status.identity, ...db.view(key, data.selected || ''),
            };
        }
        const same = () => ensure(config ? JSON.stringify(settings(data.config || {})) === key : !data.config, '设置已变化，请重新选择聊天');
        if (typeof data.op === 'string' && data.op.startsWith('web')) {
            same();
            ensure(!sending, '请等待上一次操作完成');
            sending = true;
            try {
                return await webControl(data, { web, db, key, scope, current, transfers });
            }
            finally {
                sending = false;
            }
        }
        if (['remember', 'renameChat', 'deleteChat', 'move', 'createFolder', 'renameFolder', 'deleteFolder'].includes(data.op)) {
            same();
            if (data.op === 'deleteChat') {
                ensure(!sending, '请等待本次发送完成');
                ensure(data.confirm === true, '请确认删除本机聊天');
                for (const id of db.deleteChat(key, data.chatId))
                    transfers.release(id);
            }
            else
                db.organize(key, data);
            return {};
        }
        ensure(web.mail, 'Gmail 与 Dot 未启用');
        if (data.op === 'sync') {
            const api = gmail.api(config?.sender);
            syncing ??= syncMail(api, db, key, config.dot).finally(() => { syncing = undefined; });
            await syncing;
            return {};
        }
        if (data.op === 'send' || data.op === 'direct') {
            const direct = data.op === 'direct';
            const api = gmail.api(config?.sender);
            ensure(!sending, '上一封邮件正在发送');
            ensure(JSON.stringify(settings(data.config || {})) === key, '设置已变化，请核对收件人');
            if (!direct)
                ensure(scope && scope.id === data.grant, '授权已变化，请核对当前项目');
            const { email, remote, summary } = attachments(data, direct);
            const queue = transfers.reserve(remote, scope);
            const input = { ...data, files: summary };
            const { turn, chat } = direct ? db.beginDirect(key, input) : db.begin(key, scope, input);
            queue(turn.id);
            const request = direct ? { subject: '[Dot] ' + turn.id, body: turn.prompt } : message(config, turn, chat);
            sending = true;
            try {
                const thread = await send(api, config, { ...request, files: email });
                if (direct)
                    db.sentDirect(turn.id, thread);
                else
                    db.sent(turn.id, thread);
                return { selected: turn.chat };
            }
            catch {
                // A timeout might have happened after Gmail accepted the message.
                return { selected: turn.chat, warning: '发送未确认。请核对 Gmail 已发送邮件，避免重复下发任务。' };
            }
            finally {
                sending = false;
            }
        }
        if (data.op === 'forgetGmail') {
            if (gmail.status().identity)
                gmail.setRemember(false);
            else
                gmail.disconnect();
            return {};
        }
        ensure(!sending && !syncing, '请等待本次收发结束');
        if (data.op === 'save') {
            const identity = gmail.status().identity;
            ensure(identity && data.config?.sender === identity, '请核对已登录的 Google 账号');
            const next = settings(data.config);
            const tmp = path + '.' + randomUUID();
            writeFileSync(tmp, JSON.stringify(next), { flag: 'wx', mode: 0o600 });
            if (!config)
                db.firstAccount(JSON.stringify(next));
            renameSync(tmp, path);
            if (JSON.stringify(next) !== key)
                transfers.clear();
            config = next;
            if (gmail.status().rememberGmail && !gmail.status().savedGmail) {
                try {
                    gmail.setRemember(true, next.sender);
                }
                catch (err) {
                    gmail.setRemember(false);
                    return { warning: err.message };
                }
            }
        }
        else if (data.op === 'login') {
            return { url: await gmail.login(data.switchAccount ? undefined : config?.sender, data.rememberGmail === true) };
        }
        else if (data.op === 'disconnect')
            gmail.disconnect();
        else
            throw new Notice('不支持的操作');
        return {};
    }
    return {
        control,
        disconnect: () => gmail.disconnect(),
        sink: {
            attachment(grant, id, index, offset) {
                if (web.mail || db.webReply(id))
                    return transfers.read(grant, id, index, offset);
            },
            deliver(grant, id, text) {
                if (!web.mail && !db.webReply(id))
                    return 'unknown';
                const status = db.deliver(grant, id, text);
                if (status === 'accepted')
                    transfers.release(id);
                return status;
            },
        },
        idle: () => !sending && !syncing,
        close(forget = false) {
            if (forget || !gmail.close)
                gmail.disconnect();
            else
                gmail.close();
            transfers.clear();
            db.close();
        },
    };
}
export function mountDot(ctx, current) {
    const dir = join(homedir(), '.config', 'dsh-dot-bridge');
    const flag = join(dir, 'enabled');
    let app;
    let enabled = false;
    try {
        enabled = readFileSync(flag, 'utf8') === '1';
    }
    catch (err) {
        if (err.code === 'ENOENT')
            enabled = ['settings.json', 'conversations.sqlite'].some(file => existsSync(join(dir, file)));
    }
    const devices = ['', 'edge', 'linux', 'ssh', 'vps'];
    const choice = join(dir, 'browser');
    const web = { ...browserDriver(dir), mail: enabled, device: '' };
    if (existsSync(choice)) {
        const device = readFileSync(choice, 'utf8');
        if (devices.includes(device))
            web.device = device;
    }
    const state = () => ({ enabled: web.mail || !!web.device, dotEnabled: web.mail, device: web.device });
    function prepare() {
        mkdirSync(dir, { recursive: true, mode: 0o700 });
        const info = lstatSync(dir);
        ensure(info.isDirectory() && info.uid === process.getuid?.() && !(info.mode & 0o077), '请检查 ~/.config/dsh-dot-bridge 目录属主并将权限设为 700');
    }
    async function handle(data) {
        if (data.op === 'setBrowser') {
            ensure(devices.includes(data.device), '请选择有效设备');
            ensure(!app || app.idle(), '请等待本次收发完成');
            prepare();
            const tmp = choice + '.' + randomUUID();
            writeFileSync(tmp, data.device, { flag: 'wx', mode: 0o600 });
            renameSync(tmp, choice);
            if (web.device === 'linux' && data.device !== 'linux')
                void web.close();
            web.device = data.device;
            if (!state().enabled) {
                app?.close();
                app = undefined;
            }
            return state();
        }
        if (data.op === 'toggle') {
            ensure(typeof data.enabled === 'boolean', '请确认开关状态');
            prepare();
            if (!data.enabled) {
                ensure(!app || app.idle(), '请等待本次收发结束');
                if (app && web.device)
                    app.disconnect();
                else if (app) {
                    app.close(true);
                    app = undefined;
                }
                else
                    google(join(dir, 'google.json')).disconnect();
            }
            writeFileSync(flag, data.enabled ? '1' : '0', { mode: 0o600 });
            web.mail = data.enabled;
            return state();
        }
        if (data.op === 'status' || (!state().enabled && data.op === 'view'))
            return state();
        ensure(state().enabled, '对话未启用');
        if (!app) {
            prepare();
            app = bridge(dir, current, google(join(dir, 'google.json')), web);
        }
        return { ...state(), ...await app.control(data) };
    }
    const detach = ctx.webServer.register({
        kind: 'exact', path: '/dot-bridge/control', auth: 'required',
        async handler(req, res, peer) {
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store');
            if (!owner(req, peer)) {
                res.statusCode = 403;
                return res.end(JSON.stringify({ error: '请在本机 DSH Web 中打开' }));
            }
            try {
                res.end(JSON.stringify(await handle(await input(req))));
            }
            catch (err) {
                res.statusCode = err instanceof Notice ? 400 : 500;
                res.end(JSON.stringify({ error: err instanceof Notice ? err.message : '请求未完成，请检查本机配置和网络' }));
            }
        },
    });
    return { sink: () => app?.sink, close() { detach(); app?.close(); void web.close(); } };
}

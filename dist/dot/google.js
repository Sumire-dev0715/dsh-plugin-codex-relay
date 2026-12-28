import { createServer } from 'node:http';
import { once } from 'node:events';
import { createHash, randomBytes } from 'node:crypto';
import { dirname } from 'node:path';
import { gmailVault } from './gmail-vault.js';
import { readFileSync } from 'node:fs';
import { ensure, Notice } from './core.js';
const nonce = () => randomBytes(32).toString('base64url');
const scope = ['gmail.readonly', 'gmail.send'].map(s => 'https://www.googleapis.com/auth/' + s).join(' ');
class Expired extends Notice {
}
async function request(url, options, signal) {
    let response;
    try {
        response = await fetch(url, {
            ...options, redirect: 'error', signal: AbortSignal.any([signal, AbortSignal.timeout(30000)]),
        });
    }
    catch (err) {
        throw new Notice(err.name === 'TimeoutError' ? '连接 Google 超时' : '暂时无法连接 Google');
    }
    if (response.status === 400 && options.body instanceof URLSearchParams &&
        options.body.get('grant_type') === 'refresh_token') {
        const failure = await response.json().catch(() => null);
        if (failure?.error === 'invalid_grant')
            throw new Expired('Google 授权已失效，请重新连接 Gmail');
    }
    ensure(response.status !== 401, 'Google 授权已失效，请重新连接 Gmail');
    ensure(response.ok, 'Google 请求失败（HTTP ' + response.status + '），请检查 Gmail API、权限和网络');
    return response.json();
}
export function google(path, vault = gmailVault(dirname(path))) {
    let saved = vault.exists(), restoring = false, retryAt = 0;
    let session, listener, error = '', pending = false;
    let controller = new AbortController();
    function stop() {
        clearTimeout(listener?.timer);
        listener?.close();
        listener = undefined;
        pending = false;
    }
    function close() {
        controller.abort();
        controller = new AbortController();
        stop();
        restoring = false;
        session = undefined;
        error = '';
    }
    function disconnect() {
        close();
        if (saved || vault.exists())
            vault.clear();
        saved = false;
        retryAt = 0;
    }
    function clientInfo() {
        let client;
        try {
            client = JSON.parse(readFileSync(path, 'utf8')).installed;
        }
        catch { }
        ensure(client?.client_id && client.client_secret, '请先配置 Google 桌面客户端 google.json');
        return client;
    }
    function exchange(client, params, signal) {
        return request('https://oauth2.googleapis.com/token', {
            method: 'POST',
            body: new URLSearchParams({ client_id: client.client_id, client_secret: client.client_secret, ...params }),
        }, signal);
    }
    function forgetExpired(err) {
        try {
            disconnect();
            error = err.message;
        }
        catch (failure) {
            retryAt = Infinity;
            error = failure.message;
        }
    }
    // Verify the mailbox with Google before exposing a session, including after restart.
    async function connect(client, token, sender, signal, remember) {
        const previousRefresh = token.refresh_token;
        let expires = 0, refreshing;
        const account = { api, address: '', remember: false, persist };
        function persist() {
            ensure(token.refresh_token, 'Google 未提供离线授权，请在登录前勾选「记住我」并重新连接 Gmail');
            vault.save(client.client_id, account.address, token.refresh_token);
            saved = true;
        }
        function update(next) {
            signal.throwIfAborted();
            ensure(next.access_token && next.expires_in > 0, 'Google 返回的授权无效，请重新连接 Gmail');
            token.access_token = next.access_token;
            expires = Date.now() + next.expires_in * 1000;
            if (next.refresh_token) {
                token.refresh_token = next.refresh_token;
                if (saved && account === session)
                    persist();
            }
        }
        if (token.access_token)
            update(token);
        async function api(route, body) {
            signal.throwIfAborted();
            if (Date.now() + 60000 >= expires) {
                ensure(token.refresh_token, '请重新连接 Gmail');
                refreshing ??= exchange(client, { refresh_token: token.refresh_token, grant_type: 'refresh_token' }, signal)
                    .then(update).catch(err => {
                    if (!signal.aborted && err instanceof Expired)
                        forgetExpired(err);
                    throw err;
                }).finally(() => { refreshing = undefined; });
                await refreshing;
            }
            signal.throwIfAborted();
            return request('https://gmail.googleapis.com/gmail/v1/users/me/' + route, {
                method: body ? 'POST' : 'GET', body: body ? JSON.stringify(body) : undefined,
                headers: { Authorization: 'Bearer ' + token.access_token, 'Content-Type': 'application/json' },
            }, signal);
        }
        const profile = await api('profile');
        signal.throwIfAborted();
        const address = profile.emailAddress?.toLowerCase();
        if (!address || (sender && address !== sender))
            throw new Expired('Google 账号与设置中的发件人不符');
        account.address = address;
        session = account;
        error = '';
        if (saved && token.refresh_token === previousRefresh)
            account.remember = true;
        else if (remember) {
            try {
                setRemember(true, sender);
            }
            catch (err) {
                error = err.message;
            }
        }
    }
    function setRemember(value, confirmed) {
        ensure(session && typeof value === 'boolean', '请先连接 Gmail');
        if (value) {
            // A new or switched account still needs the owner's confirmation in DSH.
            if (session.address === confirmed)
                session.persist();
        }
        else if (saved) {
            vault.clear();
            saved = false;
        }
        session.remember = value;
        error = '';
    }
    async function restore(sender) {
        if (!saved || session || listener || restoring || Date.now() < retryAt)
            return;
        const { signal } = controller;
        restoring = true;
        try {
            const client = clientInfo();
            const previous = vault.load(client.client_id);
            ensure(sender && previous.address === sender && previous.refresh, '保存的 Gmail 账号已变化，请重新连接');
            await connect(client, { refresh_token: previous.refresh }, sender, signal, true);
        }
        catch (err) {
            if (signal.aborted)
                return;
            if (err instanceof Expired)
                return forgetExpired(err);
            retryAt = Date.now() + 30000;
            error = err instanceof Notice ? err.message : 'Gmail 恢复失败，稍后自动重试';
        }
        finally {
            if (!signal.aborted)
                restoring = false;
        }
    }
    async function login(sender, remember = false) {
        disconnect();
        const client = clientInfo();
        const { signal } = controller;
        const state = nonce(), verifier = nonce();
        const challenge = createHash('sha256').update(verifier).digest('base64url');
        let redirect;
        const server = createServer(async (req, res) => {
            let url;
            try {
                url = new URL(req.url, 'http://127.0.0.1');
            }
            catch { /* reject below */ }
            res.setHeader('Content-Type', 'text/plain; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store');
            res.setHeader('Referrer-Policy', 'no-referrer');
            if (server !== listener || req.method !== 'GET' || url?.pathname !== '/' ||
                url.searchParams.get('state') !== state || pending) {
                res.statusCode = 400;
                return res.end('无效请求');
            }
            pending = true;
            try {
                const code = url.searchParams.get('code');
                ensure(code, '授权已取消');
                const token = await exchange(client, {
                    code, redirect_uri: redirect, code_verifier: verifier, grant_type: 'authorization_code',
                }, signal);
                await connect(client, token, sender, signal, remember);
                res.end('Gmail 已连接，可以关闭本页并返回 DSH。');
            }
            catch (err) {
                if (!signal.aborted)
                    error = err instanceof Notice ? err.message : '无法连接 Google，请检查网络后重新授权';
                res.end('授权未完成，请返回 DSH 查看。');
            }
            finally {
                if (listener === server)
                    stop();
            }
        });
        listener = server;
        server.listen(0, '127.0.0.1');
        try {
            await once(server, 'listening');
        }
        catch {
            if (listener === server)
                stop();
            throw new Notice('无法启动本机 Google 回调服务');
        }
        signal.throwIfAborted();
        redirect = 'http://127.0.0.1:' + server.address().port + '/';
        server.timer = setTimeout(() => {
            if (listener === server && !pending) {
                stop();
                error = '登录已超时，请重新连接';
            }
        }, 300000);
        return 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
            client_id: client.client_id, response_type: 'code', redirect_uri: redirect,
            state, scope, code_challenge: challenge, code_challenge_method: 'S256',
            access_type: 'offline', prompt: 'consent', ...(sender ? { login_hint: sender } : {}),
        });
    }
    return {
        login, disconnect, close, restore, setRemember,
        status: () => ({
            identity: session?.address, waiting: !!listener, error, restoring,
            rememberGmail: session?.remember ?? saved, savedGmail: saved,
        }),
        api(sender) {
            ensure(session, '请先连接 Gmail');
            ensure(sender && sender === session.address, '请先确认发件账号');
            return session.api;
        },
    };
}

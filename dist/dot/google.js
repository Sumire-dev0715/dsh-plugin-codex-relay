import { createServer } from 'node:http';
import { once } from 'node:events';
import { createHash, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { ensure, Notice } from './core.js';
const nonce = () => randomBytes(32).toString('base64url');
const scope = ['gmail.readonly', 'gmail.send'].map(s => 'https://www.googleapis.com/auth/' + s).join(' ');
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
    ensure(response.status !== 401, 'Google 授权已失效，请重新连接 Gmail');
    ensure(response.ok, 'Google 请求失败（HTTP ' + response.status + '），请检查 Gmail API、权限和网络');
    return response.json();
}
export function google(path) {
    let session, listener, error = '', pending = false;
    let controller = new AbortController();
    function stop() {
        clearTimeout(listener?.timer);
        listener?.close();
        listener = undefined;
        pending = false;
    }
    function disconnect() {
        controller.abort();
        controller = new AbortController();
        stop();
        session = undefined;
        error = '';
    }
    async function login(sender) {
        disconnect();
        let client;
        try {
            client = JSON.parse(readFileSync(path, 'utf8')).installed;
        }
        catch { }
        ensure(client?.client_id && client.client_secret, '请先配置 Google 桌面客户端 google.json');
        const { signal } = controller;
        const state = nonce(), verifier = nonce();
        const challenge = createHash('sha256').update(verifier).digest('base64url');
        let redirect;
        const exchange = params => request('https://oauth2.googleapis.com/token', {
            method: 'POST',
            body: new URLSearchParams({ client_id: client.client_id, client_secret: client.client_secret, ...params }),
        }, signal);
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
                const token = await exchange({ code, redirect_uri: redirect, code_verifier: verifier, grant_type: 'authorization_code' });
                let expires = Date.now() + token.expires_in * 1000;
                let refreshing;
                async function api(route, body) {
                    signal.throwIfAborted();
                    if (Date.now() + 60000 >= expires) {
                        ensure(token.refresh_token, '请重新连接 Gmail');
                        refreshing ??= exchange({ refresh_token: token.refresh_token, grant_type: 'refresh_token' })
                            .then(next => {
                            token.access_token = next.access_token;
                            expires = Date.now() + next.expires_in * 1000;
                        }).finally(() => { refreshing = undefined; });
                        await refreshing;
                    }
                    return request('https://gmail.googleapis.com/gmail/v1/users/me/' + route, {
                        method: body ? 'POST' : 'GET', body: body ? JSON.stringify(body) : undefined,
                        headers: { Authorization: 'Bearer ' + token.access_token, 'Content-Type': 'application/json' },
                    }, signal);
                }
                const profile = await api('profile');
                const address = profile.emailAddress?.toLowerCase();
                ensure(address && (!sender || address === sender), 'Google 账号与设置中的发件人不符');
                signal.throwIfAborted();
                session = { api, address };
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
        login, disconnect,
        status: () => ({ identity: session?.address, waiting: !!listener, error }),
        api(sender) {
            ensure(session, '请先连接 Gmail');
            ensure(sender && sender === session.address, '请先确认发件账号');
            return session.api;
        },
    };
}

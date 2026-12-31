// Web actions originate only in the authenticated owner panel. No general URL,
// browser command, login material or page transcript is part of the protocol.
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { dirname, isAbsolute, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { sshRequest } from './ssh.js';
import { vpsRequest } from './vps.js';
import { ensure, Notice } from './core.js';
const origin = 'https://chatgpt.com';
const routes = ['local', 'c', 'work', 'codex', 'codex/task', 'codex/tasks'];
export const pageKey = path => createHash('sha256').update(path).digest('hex').slice(0, 20).toUpperCase();
export const matchesTask = (key, id) => !!id && routes.some(prefix => pageKey('/' + prefix + '/' + id) === key);
function route(url) {
    let u;
    try {
        u = new URL(url);
    }
    catch {
        return;
    }
    if (u.origin !== origin || u.username || u.password)
        return;
    if (u.pathname === '/')
        return '/';
    const path = u.pathname.replace(/\/$/, '');
    return /^\/(?:local|c|work|codex(?:\/tasks?)?)\/[\w-]{12,100}$/.test(path) ? path : undefined;
}
const send = /^(?:发送|发送消息|发送提示|Send|Send message|Send prompt)$/i;
const steer = /^(?:引导|Steer)$/i;
const stop = /^(?:停止|停止生成|Stop|Stop generating)$/i;
const input = page => page.locator('main .ProseMirror[contenteditable="true"]:visible, #prompt-textarea[contenteditable="true"]:visible');
const button = (page, name) => page.getByRole('button', { name }).filter({ visible: true });
async function inspect(page) {
    const path = route(page.url());
    ensure(path, '请在专用 Chrome 窗口登录并打开 ChatGPT 对话');
    const box = input(page);
    ensure(await box.count() === 1, '找不到唯一的网页输入框');
    const links = await page.locator('nav a[href]:visible, aside a[href]:visible').evaluateAll(items => items.map(a => {
        const r = a.getBoundingClientRect();
        return { href: a.href, y: r.top + r.height / 2, visible: r.top >= 0 && r.bottom <= innerHeight };
    }));
    const rows = links.flatMap(({ href, y, visible }) => {
        const path = route(href);
        return visible && path && path !== '/' ? [{ key: pageKey(path), y }] : [];
    });
    const blank = await box.evaluate(el => !el.textContent && !el.querySelector('img, [contenteditable=false]'));
    const busy = await button(page, stop).count() > 0;
    ensure(path === route(page.url()), '网页已切换，请重试');
    return { key: pageKey(path), home: path === '/', blank, busy, rows };
}
export async function linuxAction(page, request) {
    const state = await inspect(page);
    const { action, from, to, text, mode } = request;
    if (action === 'inspect')
        return state;
    const box = input(page);
    const sourcePath = route(page.url());
    const same = () => { const path = route(page.url()); return path && pageKey(path) === state.key; };
    ensure(same(), '页面已变化');
    if (action === 'composer') {
        const data = await box.screenshot({ type: 'jpeg', quality: 80, timeout: 3000 });
        ensure(same(), '页面已切换');
        return { ...state, image: { jpeg: data.toString('base64') } };
    }
    ensure(same() && state.key === from && state.blank, '网页已切换或已有草稿，请先检查页面');
    if (action === 'switch') {
        ensure(to !== from && state.rows.filter(row => row.key === to).length === 1, '请先在浏览器里展开并显示目标会话');
        // Resolve the actual link again, never use a remembered position in the list.
        const links = await page.locator('nav a[href]:visible, aside a[href]:visible').elementHandles();
        for (const link of links) {
            const path = route(await link.evaluate(a => a.href));
            if (path && pageKey(path) === to) {
                ensure(same() && (await inspect(page)).blank, '网页状态已变化');
                const clicked = await link.evaluate((a, expected) => {
                    if (!a.isConnected || a.origin !== 'https://chatgpt.com' || a.pathname.replace(/\/$/, '') !== expected.to ||
                        location.pathname.replace(/\/$/, '') !== expected.from)
                        return false;
                    a.click();
                    return true;
                }, { from: sourcePath.replace(/\/$/, ''), to: path });
                ensure(clicked, '目标链接已变化，请重试');
                await page.waitForURL(url => route(url.href) === path, { timeout: 6000 });
                return { switched: true, key: to };
            }
        }
        throw new Notice('未找到目标会话');
    }
    ensure(action === 'submit' && !state.home && (mode === 'steer' || mode === 'send') &&
        mode === (state.busy ? 'steer' : 'send') && typeof text === 'string' && text.trim() && text.length <= 16000, '请核对网页状态和消息内容');
    const compose = await box.elementHandle({ timeout: 3000 });
    ensure(same() && await compose.evaluate(el => el.isConnected && el.textContent === ''), '网页已有草稿');
    await compose.fill(text, { timeout: 3000 });
    const submit = button(page, mode === 'steer' ? steer : send);
    await submit.waitFor({ timeout: 2500 });
    const btn = await submit.elementHandle({ timeout: 2500 });
    // Verify the visible text, route and action together. Never retry a click.
    const clicked = await btn.evaluate((b, { editor, text, path, label }) => {
        // Chromium renders a blank line as <div><br></div>. innerText counts
        // both the block boundary and its placeholder. Read the flat paragraphs
        // without collapsing whitespace or trusting nested rich text.
        function exactDraft() {
            const parts = [];
            for (const node of editor.childNodes) {
                if (node.nodeType === Node.TEXT_NODE) {
                    parts.push(node.data);
                    continue;
                }
                if (node.tagName === 'BR') {
                    if (!node.classList.contains('ProseMirror-trailingBreak'))
                        parts.push('\n');
                    continue;
                }
                if (!['P', 'DIV'].includes(node.tagName))
                    return false;
                if (node.previousSibling)
                    parts.push('\n');
                for (const item of node.childNodes) {
                    if (item.nodeType === Node.TEXT_NODE)
                        parts.push(item.data);
                    else if (item.tagName === 'BR') {
                        if (node.childNodes.length > 1 && !item.classList.contains('ProseMirror-trailingBreak'))
                            parts.push('\n');
                    }
                    else
                        return false;
                }
            }
            return parts.join('') === text;
        }
        if (location.origin !== 'https://chatgpt.com' || location.pathname.replace(/\/$/, '') !== path ||
            !editor.isConnected || !exactDraft() || !b.isConnected || b.disabled ||
            b.getAttribute('aria-disabled') === 'true' || !b.getClientRects().length ||
            !new RegExp(label, 'i').test((b.getAttribute('aria-label') || b.innerText).trim()))
            return false;
        b.click();
        return true;
    }, { editor: compose, text, path: sourcePath, label: (mode === 'steer' ? steer : send).source });
    ensure(clicked, '网页未准确接收草稿，请核对原会话');
    return { key: from, clicked };
}
function chromePath() {
    const cache = join(homedir(), '.cache', 'puppeteer', 'chrome');
    const choices = process.env.DSH_RELAY_CHROME ? [process.env.DSH_RELAY_CHROME] : [
        '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium',
        ...(!existsSync(cache) ? [] : readdirSync(cache).sort().reverse().map(v => join(cache, v, 'chrome-linux64/chrome'))),
    ];
    const path = choices.find(p => isAbsolute(p) && existsSync(p));
    ensure(path, '未找到 Linux Chrome，请配置本机 DSH_RELAY_CHROME');
    return path;
}
export function browserDriver(dir) {
    let context;
    async function close() {
        const old = context;
        context = null;
        await old?.close().catch(() => { });
    }
    async function run(device, request) {
        if (device === 'ssh')
            return sshRequest(request);
        if (device === 'vps')
            return vpsRequest(dir, request);
        ensure(['edge', 'linux'].includes(device), '请先在连接设置中选择浏览器');
        if (device === 'edge') {
            const root = process.env.DSH_HOME || join(homedir(), '.dsh');
            const profile = createRequire(join(root, 'profiles/web/package.json'));
            let adapter;
            try {
                const pkg = profile.resolve('dsh-plugin-chatgpt/package.json');
                adapter = await import(pathToFileURL(join(dirname(pkg), 'bridge.js')).href);
            }
            catch {
                throw new Notice('请在 DSH Web 安装 ChatGPT 窗口插件 0.1.0 或更高版本');
            }
            const { id, ...command } = request;
            try {
                return await adapter.run(command);
            }
            catch {
                throw new Notice('Edge 操作未确认，请核对独立窗口、当前对话和草稿');
            }
        }
        if (request.action === 'open') {
            if (!context) {
                const { chromium } = await import('playwright-core');
                const profile = join(dir, 'linux-chrome');
                mkdirSync(profile, { recursive: true, mode: 0o700 });
                const stat = lstatSync(profile);
                ensure(stat.isDirectory() && stat.uid === process.getuid() && !(stat.mode & 0o077), '请检查浏览器目录权限');
                const instance = await chromium.launchPersistentContext(profile, {
                    executablePath: chromePath(), headless: false, chromiumSandbox: true, viewport: null,
                    acceptDownloads: false, timeout: 20000,
                });
                context = instance;
                instance.on('close', () => { if (context === instance)
                    context = null; });
                const page = instance.pages()[0] || await instance.newPage();
                if (page.url() === 'about:blank')
                    await page.goto(origin, { waitUntil: 'domcontentloaded', timeout: 25000 });
            }
            await context.pages()[0]?.bringToFront();
            return {};
        }
        ensure(context, '请在网页连接中启动专用 Linux Chrome');
        const pages = context.pages().filter(p => route(p.url()));
        ensure(pages.length === 1, '专用 Chrome 中只能打开一个 ChatGPT 对话页');
        return linuxAction(pages[0], request);
    }
    return { run, close };
}

import { check, Problem } from './config.js';
// Only a dedicated local dev server. Never attach to the user's browser profile.
export async function preview(g, b, signal) {
    check(g.site && g.chromium, 'preview_disabled', 403);
    const origin = 'http://127.0.0.1:' + g.site;
    const path = b.path ?? '/', steps = b.steps ?? [];
    check(typeof path === 'string' && /^\/(?![/\\])/.test(path) && new URL(path, origin).origin === origin);
    check(Array.isArray(steps) && steps.length <= 8);
    for (const step of steps) {
        check(step && typeof step.selector === 'string' && step.selector.length <= 200);
        check(step.action === 'click' ||
            (step.action === 'fill' && typeof step.value === 'string' && step.value.length <= 1000));
    }
    const { chromium } = await import('playwright-core');
    const browser = await chromium
        .launch({
        executablePath: g.chromium,
        chromiumSandbox: true,
        env: { PATH: process.env.PATH ?? '/usr/bin:/bin', LANG: 'C.UTF-8' },
        timeout: 10000,
    })
        .catch(() => {
        throw new Problem(503, 'sandboxed_chromium_unavailable');
    });
    const stop = () => {
        void browser.close().catch(() => { });
    };
    signal.addEventListener('abort', stop, { once: true });
    try {
        signal.throwIfAborted();
        const ctx = await browser.newContext({
            acceptDownloads: false,
            serviceWorkers: 'block',
            viewport: { width: 1280, height: 800 },
        });
        await ctx.routeWebSocket('**/*', (ws) => ws.close());
        await ctx.route('**/*', async (route) => {
            const req = route.request();
            try {
                if (new URL(req.url()).origin !== origin || !['GET', 'HEAD'].includes(req.method())) {
                    await route.abort();
                    return;
                }
                // Avoid Chromium following a redirect to another host without a new policy check.
                const result = await route.fetch({ maxRedirects: 0, timeout: 7000 });
                if (result.status() >= 300 && result.status() < 400)
                    await route.abort();
                else
                    await route.fulfill({ response: result });
            }
            catch {
                await route.abort().catch(() => { });
            }
        });
        const page = await ctx.newPage();
        page.setDefaultTimeout(3500);
        page.on('popup', (p) => void p.close().catch(() => { }));
        const errors = [];
        page.on('pageerror', (e) => {
            if (errors.length < 8)
                errors.push(e.message.slice(0, 300));
        });
        const response = await page.goto(origin + path, { timeout: 10000, waitUntil: 'domcontentloaded' });
        for (const step of steps) {
            const target = page.locator('css=' + step.selector);
            if (step.action === 'click')
                await target.click();
            else
                await target.fill(step.value);
        }
        check(new URL(page.url()).origin === origin, 'navigation_blocked', 403);
        return {
            title: await page.title(),
            status: response?.status(),
            text: (await page.locator('body').innerText()).slice(0, 16000),
            errors,
            ...(b.screenshot === true
                ? { jpeg: (await page.screenshot({ type: 'jpeg', quality: 68 })).toString('base64') }
                : {}),
        };
    }
    catch (e) {
        if (e instanceof Problem)
            throw e;
        throw new Problem(422, 'check_site_or_selector');
    }
    finally {
        signal.removeEventListener('abort', stop);
        await browser.close();
    }
}

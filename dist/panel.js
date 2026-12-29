import { existsSync, readFileSync, realpathSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { check, agentPermission, permission, grantFile, home, identity, keyFile, loadGrant, Problem, sessionIdsOf, setSessions, validate, } from './config.js';
import { localSessions } from './conversations.js';
import { body } from './server.js';
import { forgetSession, rememberedSessions, rememberSession, replaceRemembered, } from './session-store.js';
function save(file, content) {
    const tmp = file + '.' + randomUUID();
    writeFileSync(tmp, content, { flag: 'wx', mode: 0o600 });
    renameSync(tmp, file);
}
function normalizeRoot(value) {
    return typeof value === 'string' && isAbsolute(value) && existsSync(value)
        ? realpathSync(value)
        : '';
}
function activeGrant(session) {
    try {
        return loadGrant(session).grant;
    }
    catch {
        return undefined;
    }
}
export function mountPanel(ctx, listening, refresh, liveConversations = () => undefined, liveCommands = () => undefined, session = {}) {
    // This route belongs exclusively to DSH's authenticated Web host, not port 18765.
    return ctx.webServer.register({
        kind: 'exact',
        auth: 'required',
        path: '/insp-remote-tools/control',
        async handler(req, res, peer) {
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store');
            try {
                check(peer?.principal.kind === 'owner' && req.method === 'POST' && req.headers['x-insp-panel'] === '1', 'owner_only', 403);
                const host = req.headers.host ?? '';
                check(/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host) &&
                    req.headers.origin === 'http://' + host &&
                    req.headers['sec-fetch-site'] === 'same-origin', 'local_web_required', 403);
                const b = await body(req);
                const preferences = join(home, 'panel.json');
                const audit = join(home, 'audit.jsonl');
                function authorizedConversations(active) {
                    if (!active?.agent)
                        return [];
                    const ids = sessionIdsOf(active.agent);
                    if (!ids.length)
                        return [];
                    const known = new Map(localSessions(ctx, active.root, agentPermission(active)).map((s) => [s.id, s]));
                    return ids.map((id) => known.get(id) ?? { id, title: id, model: '', status: 'unavailable' });
                }
                function state() {
                    const active = activeGrant(session);
                    let saved, history = [];
                    try {
                        saved = JSON.parse(readFileSync(preferences, 'utf8'));
                    }
                    catch { }
                    try {
                        history = readFileSync(audit, 'utf8')
                            .trim()
                            .split('\n')
                            .slice(-5)
                            .map((l) => JSON.parse(l))
                            .reverse();
                    }
                    catch { }
                    return {
                        active,
                        saved,
                        history,
                        conversations: authorizedConversations(active),
                        listening: listening(),
                        command: liveCommands()?.active(),
                        ready: existsSync(keyFile),
                    };
                }
                let result;
                switch (b.action) {
                    case 'state':
                        result = state();
                        break;
                    case 'command-log':
                    case 'command-stop': {
                        const commands = liveCommands();
                        check(commands, 'stale_grant', 409);
                        if (b.action === 'command-log')
                            result = commands.poll(b.id, b.cursor);
                        else {
                            commands.cancel(b.id);
                            result = state();
                        }
                        break;
                    }
                    case 'options': {
                        const root = normalizeRoot(b.root);
                        const providers = ctx.llm.listProviders().map((p) => p.id);
                        const presets = (await ctx.agentPresets.list()).filter((a) => !a.broken).map((a) => a.id);
                        result = {
                            providers,
                            presets,
                            sessions: root ? localSessions(ctx, root, permission(b.permission ?? 'read-only')) : [],
                            savedSessions: root ? rememberedSessions(root) : [],
                        };
                        break;
                    }
                    case 'models': {
                        check(ctx.llm.listProviders().some((p) => p.id === b.provider), 'provider_unavailable', 422);
                        result = (await ctx.llm.listModels(b.provider)).map((r) => r.id);
                        break;
                    }
                    case 'session-add':
                    case 'session-remove': {
                        check(typeof b.session === 'string' && b.session.length > 0 && b.session.length <= 200, 'invalid_session');
                        const grant = activeGrant(session);
                        const root = typeof b.root === 'string'
                            ? normalizeRoot(b.root)
                            : grant?.agent
                                ? grant.root
                                : '';
                        check(root, 'choose_project_directory');
                        const activeHere = Boolean(grant?.agent && grant.root === root);
                        const live = activeHere ? liveConversations() : undefined;
                        if (activeHere && live) {
                            if (b.action === 'session-add')
                                live.addSession(b.session);
                            else
                                live.removeSession(b.session);
                        }
                        else if (activeHere && grant?.agent) {
                            const ids = new Set(sessionIdsOf(grant.agent));
                            if (b.action === 'session-add') {
                                const candidate = localSessions(ctx, grant.root, agentPermission(grant)).find((s) => s.id === b.session);
                                check(candidate, 'session_unavailable', 409);
                                ids.add(b.session);
                            }
                            else
                                ids.delete(b.session);
                            setSessions(grant, [...ids]);
                            validate(grant, session.id);
                            save(grantFile, JSON.stringify(grant));
                            replaceRemembered(grant.root, [...ids]);
                            refresh();
                        }
                        else if (b.action === 'session-add') {
                            const candidate = localSessions(ctx, root, permission(b.permission ?? 'read-only')).find((s) => s.id === b.session);
                            check(candidate, 'session_unavailable', 409);
                            rememberSession(root, b.session);
                        }
                        else {
                            forgetSession(root, b.session);
                        }
                        result = state();
                        break;
                    }
                    case 'off':
                        session.id = undefined;
                        if (existsSync(grantFile))
                            unlinkSync(grantFile);
                        refresh();
                        result = state();
                        break;
                    case 'on': {
                        check(existsSync(keyFile), 'run_init_first');
                        const root = normalizeRoot(b.root);
                        check(root, 'choose_project_directory');
                        const continuous = b.continuous === true;
                        check(b.continuous === undefined || typeof b.continuous === 'boolean', 'invalid_duration');
                        if (continuous)
                            check(b.minutes === undefined, 'invalid_duration');
                        else
                            check(Number.isInteger(b.minutes) && b.minutes >= 1 && b.minutes <= 480, 'valid_minutes_1_to_480');
                        const mode = permission(b.permission);
                        const write = mode !== 'read-only';
                        const previous = activeGrant(session);
                        if (previous?.agent && previous.root !== root) {
                            const previousIds = sessionIdsOf(previous.agent);
                            if (previousIds.length)
                                replaceRemembered(previous.root, previousIds);
                        }
                        const g = {
                            root,
                            identity: identity(root),
                            id: randomUUID(),
                            permission: mode,
                            write,
                            until: continuous ? null : Date.now() + Number(b.minutes) * 60000,
                        };
                        if (b.site) {
                            g.site = Number(b.site);
                            check(typeof b.chromium === 'string' && isAbsolute(b.chromium) && existsSync(b.chromium), 'check_chromium_path');
                            g.chromium = realpathSync(b.chromium);
                        }
                        if (b.agent) {
                            const { routes, preset } = b.agent;
                            const ids = Array.isArray(b.agent.sessions)
                                ? b.agent.sessions
                                : b.agent.existing
                                    ? [b.agent.existing]
                                    : [];
                            const sessionIds = new Set([...rememberedSessions(root), ...ids]);
                            g.agent = { routes, preset, writable: write };
                            setSessions(g, [...sessionIds]);
                        }
                        validate(g, continuous ? g.id : undefined);
                        if (g.agent) {
                            const providers = ctx.llm.listProviders().map((p) => p.id);
                            check(g.agent.routes.every((r) => providers.includes(r.split('/')[0])), 'provider_unavailable', 422);
                            await ctx.agentPresets.resolve(g.agent.preset || undefined);
                        }
                        // Never auto-resume access or remember consent to share conversations.
                        const { sessions: _sessions, ...defaults } = g.agent ?? { sessions: undefined };
                        save(preferences, JSON.stringify({
                            root,
                            minutes: b.minutes,
                            site: g.site,
                            chromium: g.chromium,
                            defaults,
                        }));
                        save(grantFile, JSON.stringify(g));
                        session.id = continuous ? g.id : undefined;
                        if (g.agent)
                            replaceRemembered(root, g.agent.sessions ?? []);
                        refresh();
                        result = state();
                        break;
                    }
                    default:
                        throw new Problem(400, 'unknown_action');
                }
                res.end(JSON.stringify(result));
            }
            catch (e) {
                res.statusCode = e instanceof Problem ? e.status : 400;
                res.end(JSON.stringify({ error: e instanceof Problem ? e.message : 'check_local_settings' }));
            }
        },
    });
}

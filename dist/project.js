import { lstat, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { check, Problem } from './config.js';
import { preview } from './preview.js';
const hidden = /^(?:\.|node_modules$|__pycache__$|id_(rsa|ecdsa|ed25519)|credentials|secrets?\b|access\.key$)|\.(?:env|pem|pfx|key|jks|kdbx|p12|ssh|sqlite|db|crt)$/i;
function allowed(s) {
    return !hidden.test(s) && !/[\\/:\u0000-\u001f]/.test(s) && s.length > 0;
}
function revision(s) {
    return [s.dev, s.ino, s.ctimeMs, s.size].join('/');
}
async function locate(root, rel, kind) {
    check(typeof rel === 'string' && rel.length <= 1024, 'invalid_path');
    if (kind === 'dir' && rel === '')
        return { file: root, stamp: '' };
    const parts = rel.split('/');
    check(parts.every(allowed), 'outside_scope', 403);
    let file = root, stamp = '';
    for (const [index, part] of parts.entries()) {
        const last = index === parts.length - 1;
        file = join(file, part);
        const s = await lstat(file).catch((e) => {
            if (e.code === 'ENOENT')
                return undefined;
            throw e;
        });
        if (last && kind === 'new') {
            check(!s, 'already_exists', 409);
            break;
        }
        check(s, 'not_found', 404);
        if (!last || kind === 'dir')
            check(s.isDirectory(), 'directory_required', 403);
        else {
            check(s.isFile() && s.nlink === 1, 'regular_file_required', 403);
            check(s.size <= 512 * 1024, 'file_too_large', 413);
            stamp = revision(s);
        }
    }
    return { file, stamp };
}
export function project(g, runner, commands, agent) {
    const seen = new Map();
    return async (op, b, signal) => {
        function fields(...names) {
            check(Object.keys(b).every((k) => names.includes(k)), 'unexpected_field');
        }
        switch (op) {
            case 'health':
                fields();
                return {
                    version: '0.8.4',
                    permission: g.permission ?? null,
                    bash: !!g.permission,
                    agent: !!g.agent,
                    write: g.write,
                    site: g.site ?? null,
                    until: g.until,
                    ...(g.until === null ? { grantId: g.id } : {}),
                };
            case 'bash':
                fields('command', 'timeoutMs', 'requestId');
                return commands.start(b);
            case 'jobs':
            case 'poll':
            case 'cancel':
                check(g.permission, 'reauthorize_for_bash', 403);
                if (op === 'jobs') {
                    fields();
                    return commands.list();
                }
                if (op === 'poll') {
                    fields('id', 'cursor');
                    return commands.poll(b.id, b.cursor);
                }
                fields('id');
                return commands.cancel(b.id);
            case 'agents':
            case 'agent':
            case 'result': {
                check(agent && g.agent, 'agent_disabled', 403);
                return agent.dispatch(op, b, signal);
            }
            case 'list': {
                fields('path', 'offset');
                const { file } = await locate(g.root, b.path ?? '', 'dir');
                const start = b.offset ?? 0;
                check(typeof start === 'number' && Number.isSafeInteger(start) && start >= 0);
                const all = (await readdir(file, { withFileTypes: true }))
                    .filter((d) => (d.isFile() || d.isDirectory()) && allowed(d.name))
                    .map((d) => d.name + (d.isDirectory() ? '/' : ''))
                    .sort();
                return { entries: all.slice(start, start + 200), total: all.length };
            }
            case 'read': {
                fields('path', 'offset', 'limit');
                const { file, stamp } = await locate(g.root, b.path, 'file');
                const offset = b.offset ?? 1, limit = b.limit ?? 200;
                check(typeof offset === 'number' && Number.isSafeInteger(offset) && offset > 0);
                check(typeof limit === 'number' && Number.isSafeInteger(limit) && limit > 0 && limit <= 400);
                const data = await runner.run('read', { file_path: file, offset, limit }, signal);
                check(revision(await lstat(file)) === stamp, 'changed', 409);
                if (seen.size >= 512)
                    seen.clear();
                const token = randomUUID();
                seen.set(file, { token, stamp });
                return { lines: data.lines, totalLines: data.totalLines, revision: token };
            }
            case 'write':
            case 'edit': {
                check(g.write, 'read_only', 403);
                if (op === 'write')
                    fields('path', 'content', 'revision');
                else
                    fields('path', 'old', 'replacement', 'revision');
                const create = op === 'write' && b.revision === null;
                const { file, stamp } = await locate(g.root, b.path, create ? 'new' : 'file');
                const prior = seen.get(file);
                if (!create)
                    check(prior && prior.token === b.revision && prior.stamp === stamp, 'read_again', 409);
                const valid = (text) => typeof text === 'string' && !text.includes('\0');
                if (op === 'edit')
                    check(valid(b.old) && b.old !== '' && valid(b.replacement));
                else
                    check(valid(b.content));
                seen.delete(file);
                signal.throwIfAborted();
                await runner.run(op, op === 'write'
                    ? { file_path: file, content: b.content }
                    : { file_path: file, old_string: b.old, new_string: b.replacement }, signal);
                return { saved: true, path: b.path };
            }
            case 'preview':
                fields('path', 'steps', 'screenshot');
                return preview(g, b, signal);
            default:
                throw new Problem(404, 'unknown_action');
        }
    };
}

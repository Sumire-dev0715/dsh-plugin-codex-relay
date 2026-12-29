import { createServer } from 'node:http';
import { timingSafeEqual } from 'node:crypto';
import { appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { check, Problem, home, loadGrant } from './config.js';
import { Commands } from './commands.js';
import { project } from './project.js';
export async function body(req) {
    check(req.headers['content-type']?.split(';')[0] === 'application/json', 'json_required', 415);
    const chunks = [];
    let n = 0;
    for await (const part of req) {
        n += part.length;
        check(n <= 128 * 1024, 'request_too_large', 413);
        chunks.push(part);
    }
    let json;
    try {
        json = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    }
    catch {
        throw new Problem(400, 'invalid_json');
    }
    check(json && typeof json === 'object' && !Array.isArray(json));
    return json;
}
export function service(auth, runner, agent, sink, session) {
    const { grant, key } = auth;
    const commands = new Commands(grant, runner);
    const dispatch = project(grant, runner, commands, agent);
    const stopped = new AbortController();
    const pending = new Set();
    const exclusive = new Set();
    let files = Promise.resolve();
    let fileCount = 0;
    const current = () => {
        try {
            if (stopped.signal.aborted)
                return false;
            const next = loadGrant(session);
            return next.key === key && JSON.stringify(next.grant) === JSON.stringify(grant);
        }
        catch {
            return false;
        }
    };
    // File revisions and DSH observations form one transaction. Keep that lane
    // ordered, without blocking independent command, status or directory requests.
    async function schedule(op, data, signal) {
        if (op === 'attachment') {
            const { id, index, offset } = data;
            check(Object.keys(data).length === 3 && typeof id === 'string' && /^[a-f0-9]{32}$/.test(id));
            check(typeof index === 'number' && Number.isInteger(index) && index >= 0 && index < 10);
            check(typeof offset === 'number' && Number.isSafeInteger(offset) && offset >= 0);
            const part = sink?.()?.attachment(grant.id, id, index, offset);
            check(part, 'attachment_unavailable', 404);
            return part;
        }
        if (op === 'reply') {
            const { id, text } = data;
            check(Object.keys(data).length === 2 && typeof id === 'string' && /^[a-f0-9]{32}$/.test(id));
            check(typeof text === 'string' && text.trim() && !text.includes('\0') && Buffer.byteLength(text) <= 65536);
            const receiver = sink?.();
            check(receiver, 'reply_disabled', 403);
            const status = receiver.deliver(grant.id, id, text);
            check(status !== 'conflict', 'reply_conflict', 409);
            check(status === 'accepted', 'unknown_reply', 404);
            return { accepted: true };
        }
        if (op === 'read' || op === 'edit' || op === 'write') {
            check(fileCount < 4, 'files_busy', 409);
            fileCount++;
            const work = files.then(() => {
                signal.throwIfAborted();
                check(current(), 'disabled', 403);
                return dispatch(op, data, signal);
            });
            files = work.catch(() => { }).finally(() => { fileCount--; });
            return work;
        }
        if (op !== 'agent' && op !== 'preview')
            return dispatch(op, data, signal);
        check(!exclusive.has(op), 'busy', 409);
        exclusive.add(op);
        try {
            return await dispatch(op, data, signal);
        }
        finally {
            exclusive.delete(op);
        }
    }
    const server = createServer({ requestTimeout: 15000, headersTimeout: 8000 }, async (req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Connection', 'close');
        let op = '';
        const gone = new AbortController();
        res.once('close', () => gone.abort());
        try {
            check(req.method === 'POST' && !req.headers.origin && !req.headers['sec-fetch-site'], 'private_client_only', 403);
            const actual = Buffer.from(req.headers.authorization ?? '');
            const expected = Buffer.from('Bearer ' + key);
            check(actual.length === expected.length && timingSafeEqual(actual, expected), 'unauthorized', 401);
            op = /^\/v1\/([a-z]+)$/.exec(req.url ?? '')?.[1] ?? '';
            check(op && op.length <= 12, 'unknown_action', 404);
            const data = await body(req);
            check(current(), 'disabled', 403);
            const signal = AbortSignal.any([stopped.signal, gone.signal, AbortSignal.timeout(100000)]);
            signal.throwIfAborted();
            const active = schedule(op, data, signal);
            pending.add(active);
            let value;
            try {
                value = await active;
            }
            finally {
                pending.delete(active);
            }
            check(current(), 'disabled', 403);
            const out = JSON.stringify({ ok: true, value });
            check(Buffer.byteLength(out) <= 2 * 1024 * 1024, 'response_too_large', 413);
            res.end(out);
        }
        catch (e) {
            const err = e instanceof Problem ? e : new Problem(500, 'local_error');
            if (!res.destroyed) {
                res.statusCode = err.status;
                res.end(JSON.stringify({ ok: false, error: err.message }));
            }
            if (err.status === 500)
                console.warn('[remote-tools]', op, e?.name, e?.code ?? 'failed');
        }
        finally {
            if (op && op.length <= 12)
                try {
                    appendFileSync(join(home, 'audit.jsonl'), JSON.stringify({ at: new Date().toISOString(), op, status: res.statusCode }) + '\n', { mode: 0o600 });
                }
                catch {
                    console.warn('[remote-tools] audit unavailable');
                }
        }
    });
    server.maxConnections = 12;
    server.setTimeout(110000);
    return {
        server,
        current,
        scope: { id: grant.id, root: grant.root, until: grant.until },
        conversations: agent,
        commands,
        async close() {
            stopped.abort();
            agent?.stop();
            const drained = new Promise((resolve) => server.close(() => resolve()));
            server.closeAllConnections();
            await Promise.all([drained, commands.close(), Promise.allSettled(pending)]);
            await runner.close();
        },
    };
}

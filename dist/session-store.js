import { randomUUID } from 'node:crypto';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { home } from './config.js';
const file = join(home, 'conversations.json');
const validId = (v) => typeof v === 'string' && v.length > 0 && v.length <= 200 && !v.includes('\0');
const validRoot = (v) => typeof v === 'string' && isAbsolute(v) && !v.includes('\0');
function read() {
    try {
        const raw = JSON.parse(readFileSync(file, 'utf8'));
        if (!raw || typeof raw !== 'object' || Array.isArray(raw))
            return {};
        const out = {};
        for (const [root, ids] of Object.entries(raw)) {
            if (!validRoot(root) || !Array.isArray(ids))
                continue;
            const clean = [...new Set(ids.filter(validId))];
            if (clean.length)
                out[root] = clean;
        }
        return out;
    }
    catch {
        return {};
    }
}
function write(data) {
    const tmp = file + '.' + randomUUID();
    writeFileSync(tmp, JSON.stringify(data), { flag: 'wx', mode: 0o600 });
    renameSync(tmp, file);
}
export function rememberedSessions(root) {
    return validRoot(root) ? (read()[root] ?? []) : [];
}
export function rememberSession(root, id) {
    if (!validRoot(root) || !validId(id))
        return;
    const data = read();
    const ids = data[root] ?? [];
    if (ids.includes(id))
        return;
    data[root] = [...ids, id];
    write(data);
}
export function forgetSession(root, id) {
    if (!validRoot(root))
        return;
    const data = read();
    const ids = data[root];
    if (!ids || !ids.includes(id))
        return;
    const next = ids.filter((v) => v !== id);
    if (next.length)
        data[root] = next;
    else
        delete data[root];
    write(data);
}
export function replaceRemembered(root, ids) {
    if (!validRoot(root))
        return;
    const data = read();
    const clean = [...new Set(ids.filter(validId))];
    if (JSON.stringify(data[root] ?? []) === JSON.stringify(clean))
        return;
    if (clean.length)
        data[root] = clean;
    else
        delete data[root];
    write(data);
}

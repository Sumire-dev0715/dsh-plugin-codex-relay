import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { settings } from './core.js';
// Both standalone versions used a different schema. Never modify either source DB.
export function importLegacy(db, dir) {
    if (!dir || db.prepare('PRAGMA user_version').get().user_version)
        return;
    db.exec('BEGIN IMMEDIATE');
    try {
        for (const [file, migrate] of [['history.sqlite', fromBridge], ['conversations.sqlite', fromPrototype]]) {
            const path = join(dir, file);
            if (!existsSync(path))
                continue;
            const source = new DatabaseSync(path, { readOnly: true });
            try {
                migrate(db, source);
            }
            finally {
                source.close();
            }
        }
        db.exec('PRAGMA user_version = 1; COMMIT');
    }
    catch (err) {
        db.exec('ROLLBACK');
        throw err;
    }
}
const account = raw => JSON.stringify(settings(raw));
function fromBridge(db, source) {
    const key = json => account(JSON.parse(json));
    const chat = db.prepare('INSERT INTO chats VALUES(?,?,?,?,?,?)');
    for (const c of source.prepare('SELECT * FROM chats').iterate())
        chat.run(c.id, key(c.account), c.project, c.title, c.target, c.created);
    const turn = db.prepare('INSERT INTO turns VALUES(?,?,?,?,?,?,?,?)');
    for (const t of source.prepare('SELECT * FROM turns').iterate())
        turn.run(t.id, t.chat, t.grant, t.prompt, t.status, t.thread, t.answer, t.created);
    const mail = db.prepare('INSERT OR IGNORE INTO mails VALUES(?,?,?,?,?,?)');
    for (const m of source.prepare('SELECT * FROM mails ORDER BY turn IS NULL').iterate())
        mail.run(key(m.account), m.id, m.turn, m.subject, m.body, m.created);
    const cursor = db.prepare('INSERT INTO sync VALUES(?,?) ON CONFLICT(account) DO UPDATE SET since=min(since,excluded.since)');
    for (const row of source.prepare('SELECT * FROM sync').iterate())
        cursor.run(key(row.account), row.since);
}
function fromPrototype(db, source) {
    const chat = db.prepare('INSERT OR IGNORE INTO chats VALUES(?,?,?,?,?,?)');
    for (const c of source.prepare('SELECT *, (SELECT min(created) FROM turns WHERE chat=chats.id) AS created FROM chats').iterate())
        chat.run(c.id, account(c), c.root, c.title, c.target, c.created || 0);
    const turn = db.prepare('INSERT OR IGNORE INTO turns VALUES(?,?,?,?,?,?,?,?)');
    for (const t of source.prepare('SELECT * FROM turns').iterate())
        turn.run(t.id, t.chat, t.grantId, t.prompt, t.status === 'sent' ? 'sent' : 'unknown', t.thread, t.answer, t.created);
    const previous = source.prepare('SELECT * FROM settings').get();
    if (previous)
        db.prepare('INSERT OR IGNORE INTO bootstrap VALUES(?)').run(account(previous));
    const match = source.prepare(`SELECT t.id,c.env FROM turns t JOIN chats c ON t.chat=c.id
    WHERE c.sender=? AND c.dot=? AND (instr(?,t.id)>0 OR t.thread=?) ORDER BY t.created DESC LIMIT 1`);
    const mail = db.prepare('INSERT OR IGNORE INTO mails VALUES(?,?,?,?,?,?)');
    for (const m of source.prepare('SELECT * FROM inbox').iterate()) {
        const t = match.get(m.sender, m.dot, m.subject, m.thread);
        mail.run(account({ ...m, env: t?.env || previous?.env || 'pod' }), m.id, t?.id || null, m.subject, m.body, m.received);
    }
}

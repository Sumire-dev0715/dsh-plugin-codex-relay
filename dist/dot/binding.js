import { ensure } from './core.js';
// A local chat ID and a reply token are both 32 hex digits. Neither is a task ID.
const uuid = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i;
const link = /^https:\/\/chatgpt\.com\/codex\/(?:tasks?\/)?([^/?#\s]+)\/?(?:[?#]\S*)?$/i;
export function taskId(value) {
    if (typeof value !== 'string' || value.length > 1024)
        return null;
    const text = value.trim();
    const id = text.match(link)?.[1] || text;
    if (uuid.test(id))
        return id.toLowerCase();
    return /^task_[a-zA-Z0-9_-]{12,100}$/.test(id) ? id : null;
}
// Only consider explicit metadata in the reply, never quoted instructions.
function metadata(body) {
    const ids = new Set();
    let title, invalid = false, code = false;
    for (const raw of body.split(/\r?\n/)) {
        const line = raw.trim();
        if (/^(?:```|~~~)/.test(line)) {
            code = !code;
            continue;
        }
        if (code || !line || line.startsWith('>'))
            continue;
        if (/^(?:On .+ wrote:|[在于].+写道[：:]|由\s*ChatGPT\s*中的个人助理|---+\s*Original Message)/i.test(line))
            break;
        const field = line.replace(/^(?:[-*•]\s+)?/, '').replace(/[*`]/g, '');
        const name = field.match(/^(?:任务|对话)(?:名称|标题|名)\s*[：:]\s*(.{1,60})$/);
        if (name && !/^DSH-/i.test(name[1]))
            title = name[1].trim();
        const label = field.match(/^(?:Codex\s*)?(?:(?:任务|对话|task)\s*ID|(?:任务|对话)?链接)\s*[：:]\s*(.*)$/i);
        if (!label && !link.test(field))
            continue;
        const value = (label?.[1] || field).replace(/^<(.+)>$/, '$1');
        const id = taskId(value);
        if (id)
            ids.add(id);
        else if (label && !/^链接/.test(field))
            invalid = true;
    }
    return { ids, title, invalid };
}
export function bindings(db) {
    db.exec(`CREATE TABLE IF NOT EXISTS bindings(
    chat TEXT PRIMARY KEY REFERENCES chats(id), task TEXT UNIQUE, review INTEGER NOT NULL DEFAULT 0);
    CREATE INDEX IF NOT EXISTS mails_by_turn ON mails(turn,account);`);
    const get = db.prepare('SELECT task,review FROM bindings WHERE chat=?');
    const owner = db.prepare('SELECT chat FROM bindings WHERE task=?');
    const hold = db.prepare('UPDATE bindings SET review=1 WHERE chat=?');
    const set = db.prepare('UPDATE bindings SET task=?,review=0 WHERE chat=?');
    const rename = db.prepare('UPDATE chats SET title=? WHERE id=?');
    function bind(chat, value) {
        const id = taskId(value);
        ensure(id, '请填写完整的 Codex 任务 ID 或对话链接');
        const current = get.get(chat);
        ensure(!current.task || current.task === id, '此聊天已绑定其他任务，不能更换');
        ensure(!owner.get(id) || current.task === id, '这个任务已关联其他聊天，请从原聊天继续');
        set.run(id, chat);
        return id;
    }
    // Backfill once, considering all historical candidates before assigning any.
    const history = db.prepare(`SELECT body FROM mails m JOIN turns t ON m.turn=t.id
    WHERE t.chat=? AND m.account=? ORDER BY m.created`);
    const pending = db.prepare('SELECT * FROM chats WHERE id NOT IN (SELECT chat FROM bindings)').all();
    const counts = new Map();
    for (const c of pending) {
        const ids = new Set();
        for (const { body } of history.all(c.id, c.account)) {
            const data = metadata(body);
            for (const id of data.ids)
                ids.add(id);
            if (data.invalid)
                c.invalid = true;
            if (data.ids.size && data.title)
                c.name = data.title;
        }
        for (const id of ids)
            counts.set(id, (counts.get(id) || 0) + 1);
        if (ids.size === 1)
            c.task = [...ids][0];
    }
    if (pending.length) {
        db.exec('BEGIN IMMEDIATE');
        try {
            for (const c of pending) {
                const safe = c.task && !c.invalid && counts.get(c.task) === 1 && !owner.get(c.task)
                    && (!c.target || taskId(c.target) === c.task);
                db.prepare('INSERT INTO bindings VALUES(?,?,?)').run(c.id, safe ? c.task : null, safe ? 0 : 1);
                if (safe && c.name)
                    rename.run(c.name, c.id);
            }
            db.exec('COMMIT');
        }
        catch (err) {
            db.exec('ROLLBACK');
            throw err;
        }
    }
    return {
        bind,
        create(chat, existing) {
            db.prepare('INSERT INTO bindings(chat) VALUES(?)').run(chat);
            return existing ? bind(chat, existing) : null;
        },
        route(chat) {
            const current = get.get(chat);
            ensure(current.task && !current.review, '请先确认 Codex 任务 ID');
            return current.task;
        },
        receive(chat, body) {
            const current = get.get(chat);
            if (current.review)
                return;
            const { ids, title, invalid } = metadata(body);
            const [id] = ids;
            if (invalid || ids.size > 1 || (id && (current.task ? current.task !== id : owner.get(id)))) {
                hold.run(chat);
                return;
            }
            if (!id)
                return;
            if (!current.task)
                set.run(id, chat);
            if (title)
                rename.run(title, chat);
        },
    };
}

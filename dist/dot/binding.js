import { ensure } from './core.js';
// A local chat ID and a reply token are both 32 hex digits. Neither is a task ID.
const uuid = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i;
const link = /^https:\/\/chatgpt\.com\/codex\/(?:tasks?\/)?([^/?#\s]+)\/?(?:[?#]\S*)?$/i;
function taskId(value) {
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
    let title, invalid = false, code = false, created = false, denied = false;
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
        if (/^(?:对话状态|任务状态)\s*[：:]\s*无法续接|(?:不是|并非|不是由|并非由)(?:我|本人|Dot)\s*(?:所)?创建/i.test(field))
            denied = true;
        if (/已(?:经)?(?:新建|创建|建立)|(?:新建|创建)成功|^对话来源\s*[：:]\s*Dot 新建/i.test(field))
            created = true;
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
    return { ids, title, invalid, created, denied };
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
    // v0.7 allowed arbitrary task IDs. Only a creation reply on the first turn
    // can establish provenance for an old binding. Never replace its saved ID.
    const upgrade = db.prepare('PRAGMA user_version').get().user_version < 2;
    const pending = db.prepare(`SELECT c.id,c.account,c.target,b.task,b.review
    FROM chats c LEFT JOIN bindings b ON b.chat=c.id WHERE b.chat IS NULL OR ?`).all(+upgrade);
    const history = db.prepare(`SELECT m.body,m.turn FROM mails m JOIN turns t ON m.turn=t.id
    WHERE t.chat=? AND m.account=? ORDER BY m.created`);
    const first = db.prepare('SELECT id FROM turns WHERE chat=? ORDER BY created,rowid LIMIT 1');
    const counts = new Map();
    for (const c of pending) {
        const ids = new Set();
        const initial = first.get(c.id)?.id;
        for (const { body, turn } of history.all(c.id, c.account)) {
            const data = metadata(body);
            for (const id of data.ids)
                ids.add(id);
            if (data.denied || data.invalid)
                c.invalid = true;
            if (turn === initial && data.created && data.ids.size === 1)
                c.source = [...data.ids][0];
            if (data.ids.size && data.title)
                c.name = data.title;
        }
        for (const id of ids)
            counts.set(id, (counts.get(id) || 0) + 1);
        if (ids.size > 1)
            c.invalid = true;
    }
    if (pending.length || upgrade) {
        db.exec('BEGIN IMMEDIATE');
        try {
            for (const c of pending) {
                const id = c.source;
                const safe = id && !c.invalid && !c.review && counts.get(id) === 1 &&
                    (!c.target || taskId(c.target) === id) && (!c.task || c.task === id) &&
                    (!owner.get(id) || owner.get(id).chat === c.id);
                if (c.review == null)
                    db.prepare('INSERT INTO bindings(chat) VALUES(?)').run(c.id);
                if (safe) {
                    set.run(id, c.id);
                    if (c.name)
                        rename.run(c.name, c.id);
                }
                else if (c.task || c.invalid || id || c.target || c.review == null)
                    hold.run(c.id);
            }
            if (upgrade)
                db.exec('PRAGMA user_version=2');
            db.exec('COMMIT');
        }
        catch (err) {
            db.exec('ROLLBACK');
            throw err;
        }
    }
    return {
        create(chat) {
            db.prepare('INSERT INTO bindings(chat) VALUES(?)').run(chat);
        },
        route(chat) {
            const current = get.get(chat);
            ensure(!current.review, '无法确认原对话，请新建聊天');
            ensure(current.task, '请等待 Dot 确认新对话');
            return current.task;
        },
        receive(chat, turn, body) {
            const current = get.get(chat);
            if (current.review)
                return;
            const { ids, title, invalid, denied } = metadata(body);
            const [id] = ids;
            if (denied || ids.size > 1 || (id && (current.task ? current.task !== id : owner.get(id)))) {
                hold.run(chat);
                return;
            }
            if (invalid || !id || (!current.task && first.get(chat)?.id !== turn))
                return;
            if (!current.task)
                set.run(id, chat);
            if (title)
                rename.run(title, chat);
        },
    };
}

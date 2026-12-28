import { bindings } from './binding.js';
import { folders } from './folders.js';
import { importLegacy } from './migrate.js';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes } from 'node:crypto';
import { closeSync, openSync } from 'node:fs';
import { delivery, ensure, linkMail, preferences } from './core.js';
const uid = () => randomBytes(16).toString('hex');
export function openStore(path, dir) {
    if (path !== ':memory:')
        closeSync(openSync(path, 'a', 0o600));
    const db = new DatabaseSync(path);
    db.exec(`
    PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS bootstrap(config TEXT PRIMARY KEY);
    CREATE TABLE IF NOT EXISTS chats(
      id TEXT PRIMARY KEY, account TEXT, project TEXT, title TEXT, target TEXT, created INTEGER);
    CREATE TABLE IF NOT EXISTS turns(
      id TEXT PRIMARY KEY, chat TEXT REFERENCES chats(id), grant TEXT, prompt TEXT,
      status TEXT, thread TEXT, answer TEXT, created INTEGER);
    CREATE INDEX IF NOT EXISTS turns_by_chat ON turns(chat,created);
    CREATE TABLE IF NOT EXISTS turn_preferences(
      turn TEXT PRIMARY KEY REFERENCES turns(id), model TEXT NOT NULL, effort TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS message_options(
      id TEXT PRIMARY KEY, tier TEXT NOT NULL, files TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS direct_messages(
      id TEXT PRIMARY KEY, account TEXT NOT NULL, prompt TEXT NOT NULL, thread TEXT, created INTEGER);
    CREATE INDEX IF NOT EXISTS direct_by_account ON direct_messages(account,created);
    CREATE TABLE IF NOT EXISTS mails(
      account TEXT, id TEXT, turn TEXT, subject TEXT, body TEXT, created INTEGER,
      PRIMARY KEY(account,id));
    CREATE TABLE IF NOT EXISTS sync(account TEXT PRIMARY KEY, since INTEGER);
  `);
    let links, library;
    try {
        importLegacy(db, dir);
        links = bindings(db);
        library = folders(db);
    }
    catch (err) {
        db.close();
        throw err;
    }
    const query = sql => db.prepare(sql);
    const chatById = id => query('SELECT * FROM chats WHERE id = ?').get(id);
    const turnById = id => query('SELECT * FROM turns WHERE id = ?').get(id);
    function record(id, files, tier = '') {
        if (tier || files.length)
            query('INSERT INTO message_options VALUES(?,?,?)').run(id, tier, JSON.stringify(files));
    }
    function unpack(rows) {
        for (const row of rows)
            row.files = JSON.parse(row.files || '[]');
        return rows;
    }
    function validate(id, prompt) {
        ensure(typeof id === 'string' && /^[a-f0-9]{32}$/.test(id), '消息编号无效');
        ensure(!turnById(id) && !query('SELECT 1 FROM direct_messages WHERE id=?').get(id), '已提交过，请查看记录');
        ensure(typeof prompt === 'string' && prompt.trim() && prompt.length <= 16000, '消息需在 1 到 16000 字符之间');
    }
    return {
        organize(account, data) {
            ensure(data.op !== 'bind', '仅支持由 Dot 新建的对话');
            if (data.op === 'move') {
                ensure(typeof data.chatId === 'string' && chatById(data.chatId)?.account === account, '找不到聊天');
            }
            library.change(account, data);
        },
        beginDirect(account, { id, prompt, files = [] }) {
            validate(id, prompt);
            db.exec('BEGIN IMMEDIATE');
            try {
                query('INSERT INTO direct_messages(id,account,prompt,created) VALUES(?,?,?,?)')
                    .run(id, account, prompt, Date.now());
                record(id, files);
                db.exec('COMMIT');
            }
            catch (err) {
                db.exec('ROLLBACK');
                throw err;
            }
            return { turn: { id, prompt, chat: 'dot' } };
        },
        previous: () => query('SELECT config FROM bootstrap').get()?.config,
        close: () => db.close(),
        begin(account, scope, input) {
            const { id, prompt, chatId } = input;
            validate(id, prompt);
            ensure(!input.target && !input.existingTask && !input.task, '仅支持由 Dot 新建的对话');
            const chat = chatId ? chatById(chatId) : null;
            if (chatId) {
                ensure(chat?.account === account && chat.project === scope.root, '请切回原项目和账号，或新建对话');
            }
            const { model, effort, tier } = preferences(input);
            const turn = { id, prompt, model, effort, tier, files: input.files || [], chat: chat?.id || uid(), until: scope.until };
            let task;
            const now = Date.now();
            db.exec('BEGIN IMMEDIATE');
            try {
                if (chat)
                    task = links.route(chat.id);
                else {
                    query('INSERT INTO chats VALUES(?,?,?,?,?,?)')
                        .run(turn.chat, account, scope.root, prompt.trim().slice(0, 40), '', now);
                    links.create(turn.chat);
                }
                query('INSERT INTO turns(id,chat,grant,prompt,status,created) VALUES(?,?,?,?,?,?)')
                    .run(id, turn.chat, scope.id, prompt, 'unknown', now);
                record(id, turn.files, tier);
                if (model || effort)
                    query('INSERT INTO turn_preferences(turn,model,effort) VALUES(?,?,?)')
                        .run(id, model, effort);
                db.exec('COMMIT');
            }
            catch (err) {
                db.exec('ROLLBACK');
                throw err;
            }
            return { turn, chat: task ? { task } : null };
        },
        sentDirect(id, thread) {
            query('UPDATE direct_messages SET thread=? WHERE id=?').run(thread, id);
        },
        sent(id, thread) {
            query("UPDATE turns SET status='sent',thread=? WHERE id=?").run(thread, id);
        },
        deliver(grant, id, text) {
            const turn = turnById(id);
            const result = delivery(turn, grant, text);
            if (result === 'accepted' && turn.answer == null)
                query('UPDATE turns SET answer=? WHERE id=? AND answer IS NULL').run(text, id);
            return result;
        },
        since: account => query('SELECT since FROM sync WHERE account=?').get(account)?.since,
        seen: (account, id) => !!query('SELECT 1 FROM mails WHERE account=? AND id=?').get(account, id),
        receive(account, mail) {
            const turns = query('SELECT t.id,t.thread FROM turns t JOIN chats c ON c.id=t.chat WHERE c.account=? ' +
                'UNION ALL SELECT id,thread FROM direct_messages WHERE account=?').all(account, account);
            const id = linkMail(mail, turns);
            const chat = id && turnById(id)?.chat;
            db.exec('BEGIN IMMEDIATE');
            try {
                const result = query('INSERT OR IGNORE INTO mails VALUES(?,?,?,?,?,?)')
                    .run(account, mail.id, id, mail.subject, mail.body, mail.created);
                if (result.changes && chat)
                    links.receive(chat, id, mail.body);
                db.exec('COMMIT');
            }
            catch (err) {
                db.exec('ROLLBACK');
                throw err;
            }
        },
        synced(account, time) {
            query('INSERT OR REPLACE INTO sync VALUES(?,?)').run(account, time);
        },
        view(account, selected) {
            const folders = library.list(account);
            const chats = query(`SELECT c.id,c.project,c.title,c.created,b.task,b.review,coalesce(f.folder,'default') AS folder
        FROM chats c JOIN bindings b ON b.chat=c.id LEFT JOIN chat_folders f ON f.chat=c.id
        WHERE c.account=? ORDER BY (SELECT max(created) FROM turns WHERE chat=c.id) DESC,c.rowid DESC`).all(account);
            if (selected === 'dot') {
                const direct = query(`SELECT d.id, d.prompt AS body, d.created, d.thread, 1 AS outgoing, o.files
          FROM direct_messages d LEFT JOIN message_options o ON o.id=d.id WHERE d.account=?
          UNION ALL SELECT m.id, m.body, m.created, NULL, 0, NULL
          FROM mails m JOIN direct_messages d ON d.id=m.turn AND d.account=m.account
          WHERE m.account=? ORDER BY created, outgoing DESC`).all(account, account);
                return { folders, chats, direct: unpack(direct), synced: this.since(account) };
            }
            const active = chats.find(c => c.id === selected);
            const turns = active ? query('SELECT t.id,t.prompt,t.status,t.answer,t.created,p.model,p.effort,o.tier,o.files ' +
                'FROM turns t LEFT JOIN turn_preferences p ON p.turn=t.id LEFT JOIN message_options o ON o.id=t.id WHERE t.chat=? ORDER BY t.created,t.rowid').all(active.id) : [];
            const mails = selected === 'inbox'
                ? query('SELECT * FROM mails WHERE account=? ORDER BY created DESC LIMIT 100').all(account)
                : query('SELECT m.* FROM mails m JOIN turns t ON m.turn=t.id WHERE m.account=? AND t.chat=? ORDER BY m.created').all(account, active?.id || '');
            return { folders, chats, turns: unpack(turns), mails, synced: this.since(account) };
        },
    };
}

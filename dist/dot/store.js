import { matchesTask } from './browser.js';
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
    CREATE TABLE IF NOT EXISTS chat_settings(
      chat TEXT PRIMARY KEY REFERENCES chats(id) ON DELETE CASCADE, alias TEXT, model TEXT, effort TEXT, tier TEXT);
    CREATE TABLE IF NOT EXISTS turns(
      id TEXT PRIMARY KEY, chat TEXT REFERENCES chats(id), grant TEXT, prompt TEXT,
      status TEXT, thread TEXT, answer TEXT, created INTEGER);
    CREATE INDEX IF NOT EXISTS turns_by_chat ON turns(chat,created);
    CREATE TABLE IF NOT EXISTS turn_preferences(
      turn TEXT PRIMARY KEY REFERENCES turns(id), model TEXT NOT NULL, effort TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS message_options(
      id TEXT PRIMARY KEY, tier TEXT NOT NULL, files TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS web_bindings(
      chat TEXT PRIMARY KEY REFERENCES chats(id) ON DELETE CASCADE,
      page TEXT NOT NULL UNIQUE, standalone INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS web_turns(
      turn TEXT PRIMARY KEY REFERENCES turns(id) ON DELETE CASCADE,
      device TEXT NOT NULL, relay INTEGER NOT NULL);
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
    function owned(account, id) {
        ensure(typeof id === 'string' && chatById(id)?.account === account, '找不到聊天');
    }
    function remember(id, { model, effort, tier }) {
        query(`INSERT INTO chat_settings(chat,model,effort,tier) VALUES(?,?,?,?)
      ON CONFLICT(chat) DO UPDATE SET model=excluded.model,effort=excluded.effort,tier=excluded.tier`)
            .run(id, model, effort, tier);
    }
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
    function webTarget(account, scope, chatId) {
        owned(account, chatId);
        const c = chatById(chatId);
        const row = query('SELECT * FROM web_bindings WHERE chat=?').get(chatId);
        ensure(row, '请先绑定网页会话');
        if (!row.standalone)
            ensure(matchesTask(row.page, links.route(chatId)), '原任务已变化');
        ensure(!c.project || !scope || c.project === scope.root, '请切回绑定时的项目');
        return { ...row, project: c.project };
    }
    return {
        webTarget,
        webReply: id => !!query('SELECT 1 FROM web_turns WHERE turn=? AND relay=1').get(id),
        firstAccount(account) {
            // Only chats created before the first Gmail setup have the empty namespace.
            db.exec('BEGIN IMMEDIATE');
            try {
                query("UPDATE chats SET account=? WHERE account='{}'").run(account);
                query("UPDATE folders SET account=? WHERE account='{}'").run(account);
                db.exec('COMMIT');
            }
            catch (err) {
                db.exec('ROLLBACK');
                throw err;
            }
        },
        bindWeb(account, scope, { chatId, page, title }) {
            ensure(typeof page === 'string' && /^[0-9A-F]{20}$/.test(page), '网页标识无效');
            const existing = query('SELECT chat FROM web_bindings WHERE page=?').get(page);
            if (existing) {
                ensure(!chatId || chatId === existing.chat, '网页已经绑定其他对话');
                webTarget(account, scope, existing.chat);
                return existing.chat;
            }
            const id = chatId || uid();
            if (chatId) {
                owned(account, chatId);
                ensure(chatById(id).project === scope?.root, '请切回原项目');
                ensure(matchesTask(page, links.route(id)), '当前网页与 Dot 确认的原任务不一致');
                ensure(!query('SELECT 1 FROM web_bindings WHERE chat=?').get(id), '请先解除旧网页绑定');
            }
            else {
                ensure(typeof title === 'string' && title.trim() && title.length <= 80 && !/[\x00-\x1f]/.test(title), '请输入聊天名称');
                const bound = query('SELECT task FROM bindings WHERE task IS NOT NULL').all();
                ensure(!bound.some(r => matchesTask(page, r.task)), '该任务已有 Dot 聊天，请在原聊天中绑定');
            }
            db.exec('BEGIN IMMEDIATE');
            try {
                if (!chatId) {
                    query('INSERT INTO chats VALUES(?,?,?,?,?,?)').run(id, account, scope?.root || '', title.trim(), '', Date.now());
                    links.create(id);
                }
                query('INSERT INTO web_bindings VALUES(?,?,?)').run(id, page, chatId ? 0 : 1);
                db.exec('COMMIT');
            }
            catch (err) {
                db.exec('ROLLBACK');
                throw err;
            }
            return id;
        },
        unlinkWeb(account, chatId, page) {
            owned(account, chatId);
            const row = query('DELETE FROM web_bindings WHERE chat=? AND page=? AND standalone=0').run(chatId, page);
            ensure(row.changes, '只能解除 Dot 聊天的网页绑定');
        },
        organize(account, data) {
            const { op, chatId, name } = data;
            ensure(op !== 'bind', '仅支持由 Dot 新建的对话');
            if (['move', 'renameChat', 'remember'].includes(op))
                owned(account, chatId);
            if (op === 'remember')
                return remember(chatId, preferences(data));
            if (op === 'renameChat') {
                ensure(typeof name === 'string' && name.trim() && name.length <= 80 && !/[\x00-\x1f]/.test(name), '请输入 1 到 80 个字符的聊天名称');
                query('INSERT INTO chat_settings(chat,alias) VALUES(?,?) ON CONFLICT(chat) DO UPDATE SET alias=excluded.alias')
                    .run(chatId, name.trim());
                return;
            }
            library.change(account, data);
        },
        deleteChat(account, chatId) {
            owned(account, chatId);
            db.exec('BEGIN IMMEDIATE');
            try {
                const ids = query('SELECT id FROM turns WHERE chat=?').all(chatId).map(row => row.id);
                // Retain inbox messages and Gmail sync deduplication, not their links to deleted turns.
                query('UPDATE mails SET turn=NULL WHERE account=? AND turn IN (SELECT id FROM turns WHERE chat=?)').run(account, chatId);
                query('DELETE FROM turn_preferences WHERE turn IN (SELECT id FROM turns WHERE chat=?)').run(chatId);
                query('DELETE FROM message_options WHERE id IN (SELECT id FROM turns WHERE chat=?)').run(chatId);
                query('DELETE FROM turns WHERE chat=?').run(chatId);
                query('DELETE FROM chat_folders WHERE chat=?').run(chatId);
                query('DELETE FROM bindings WHERE chat=?').run(chatId);
                query('DELETE FROM chats WHERE id=? AND account=?').run(chatId, account);
                db.exec('COMMIT');
                return ids;
            }
            catch (err) {
                db.exec('ROLLBACK');
                throw err;
            }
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
        begin(account, scope, input, web = null) {
            const { id, prompt, chatId } = input;
            validate(id, prompt);
            ensure(!input.target && !input.existingTask && !input.task, '仅支持由 Dot 新建的对话');
            const chat = chatId ? chatById(chatId) : null;
            if (web) {
                const target = webTarget(account, scope, chatId);
                ensure(target.page === web.page && (!web.relay || (scope && (!target.project || target.project === scope.root))), '请检查网页和授权项目');
            }
            else if (chatId) {
                ensure(chat?.account === account && chat.project === scope.root, '请切回原项目和账号，或新建对话');
            }
            const { model, effort, tier } = preferences(input);
            const turn = { id, prompt, model, effort, tier, files: input.files || [], chat: chat?.id || uid(), until: scope?.until, grantId: scope?.id };
            let task;
            const now = Date.now();
            db.exec('BEGIN IMMEDIATE');
            try {
                if (web) {
                    if (web.relay && !chat.project)
                        query('UPDATE chats SET project=? WHERE id=?').run(scope.root, chat.id);
                }
                else if (chat)
                    task = links.route(chat.id);
                else {
                    query('INSERT INTO chats VALUES(?,?,?,?,?,?)')
                        .run(turn.chat, account, scope.root, prompt.trim().slice(0, 40), '', now);
                    links.create(turn.chat);
                }
                query('INSERT INTO turns(id,chat,grant,prompt,status,created) VALUES(?,?,?,?,?,?)')
                    .run(id, turn.chat, web && !web.relay ? '' : scope.id, prompt, 'unknown', now);
                if (web)
                    query('INSERT INTO web_turns VALUES(?,?,?)').run(id, web.device, +web.relay);
                else
                    remember(turn.chat, turn);
                record(id, turn.files, tier);
                if (!web && (model || effort))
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
            if (!grant)
                return 'unknown';
            const result = delivery(turn, grant, text);
            if (result === 'accepted' && turn.answer == null)
                query('UPDATE turns SET answer=? WHERE id=? AND answer IS NULL').run(text, id);
            return result;
        },
        since: account => query('SELECT since FROM sync WHERE account=?').get(account)?.since,
        seen: (account, id) => !!query('SELECT 1 FROM mails WHERE account=? AND id=?').get(account, id),
        receive(account, mail) {
            const turns = query('SELECT t.id,t.thread FROM turns t JOIN chats c ON c.id=t.chat WHERE c.account=? AND NOT EXISTS(SELECT 1 FROM web_turns w WHERE w.turn=t.id) ' +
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
            const chats = query(`SELECT c.id,c.project,coalesce(s.alias,c.title) AS title,c.created,b.task,b.review,w.page,w.standalone,coalesce(f.folder,'default') AS folder
        FROM chats c JOIN bindings b ON b.chat=c.id LEFT JOIN web_bindings w ON w.chat=c.id LEFT JOIN chat_folders f ON f.chat=c.id
        LEFT JOIN chat_settings s ON s.chat=c.id WHERE c.account=? ORDER BY (SELECT max(created) FROM turns WHERE chat=c.id) DESC,c.rowid DESC`).all(account);
            if (selected === 'dot') {
                const direct = query(`SELECT d.id, d.prompt AS body, d.created, d.thread, 1 AS outgoing, o.files
          FROM direct_messages d LEFT JOIN message_options o ON o.id=d.id WHERE d.account=?
          UNION ALL SELECT m.id, m.body, m.created, NULL, 0, NULL
          FROM mails m JOIN direct_messages d ON d.id=m.turn AND d.account=m.account
          WHERE m.account=? ORDER BY created, outgoing DESC`).all(account, account);
                return { folders, chats, direct: unpack(direct), synced: this.since(account) };
            }
            const active = chats.find(c => c.id === selected);
            const choices = active && query('SELECT model,effort,tier FROM chat_settings WHERE chat=? AND model IS NOT NULL').get(active.id);
            const turns = active ? query('SELECT t.id,t.prompt,t.status,t.answer,t.created,p.model,p.effort,o.tier,o.files,w.device,w.relay ' +
                'FROM turns t LEFT JOIN web_turns w ON w.turn=t.id LEFT JOIN turn_preferences p ON p.turn=t.id LEFT JOIN message_options o ON o.id=t.id WHERE t.chat=? ORDER BY t.created,t.rowid').all(active.id) : [];
            const mails = selected === 'inbox'
                ? query('SELECT * FROM mails WHERE account=? ORDER BY created DESC LIMIT 100').all(account)
                : query('SELECT m.* FROM mails m JOIN turns t ON m.turn=t.id WHERE m.account=? AND t.chat=? ORDER BY m.created').all(account, active?.id || '');
            return { folders, chats, choices, turns: unpack(turns), mails, synced: this.since(account) };
        },
    };
}

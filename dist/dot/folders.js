import { randomUUID } from 'node:crypto';
import { ensure } from './core.js';
// No membership row means the built-in folder. It cannot be deleted, even when empty.
const home = { id: 'default', name: '默认文件夹' };
export function folders(db) {
    db.exec(`CREATE TABLE IF NOT EXISTS folders(
    id TEXT PRIMARY KEY, account TEXT NOT NULL, name TEXT NOT NULL COLLATE NOCASE, UNIQUE(account,name));
    CREATE TABLE IF NOT EXISTS chat_folders(
    chat TEXT PRIMARY KEY REFERENCES chats(id), folder TEXT NOT NULL REFERENCES folders(id) ON DELETE CASCADE);`);
    const list = db.prepare('SELECT id,name FROM folders WHERE account=? ORDER BY rowid');
    const owned = db.prepare('SELECT 1 FROM folders WHERE id=? AND account=?');
    return {
        list: account => [home, ...list.all(account)],
        change(account, { op, folderId, name, chatId }) {
            if (op === 'move' && folderId === home.id) {
                db.prepare('DELETE FROM chat_folders WHERE chat=?').run(chatId);
                return;
            }
            if (op !== 'createFolder') {
                ensure(folderId !== home.id, '默认文件夹始终保留');
                ensure(typeof folderId === 'string' && owned.get(folderId, account), '找不到文件夹');
            }
            if (op === 'move') {
                db.prepare('INSERT OR REPLACE INTO chat_folders VALUES(?,?)').run(chatId, folderId);
            }
            else if (op === 'deleteFolder') {
                db.prepare('DELETE FROM folders WHERE id=?').run(folderId);
            }
            else {
                ensure(typeof name === 'string' && name.trim() && name.trim().length <= 40 && !/[\x00-\x1f]/.test(name), '文件夹名称需在 1 到 40 字符之间');
                name = name.trim();
                const duplicate = db.prepare('SELECT id FROM folders WHERE account=? AND name=?').get(account, name);
                ensure(name !== home.name && (!duplicate || (op === 'renameFolder' && duplicate.id === folderId)), '文件夹名称已存在');
                if (op === 'createFolder')
                    db.prepare('INSERT INTO folders VALUES(?,?,?)').run(randomUUID(), account, name);
                else if (op === 'renameFolder')
                    db.prepare('UPDATE folders SET name=? WHERE id=?').run(name, folderId);
            }
        },
    };
}

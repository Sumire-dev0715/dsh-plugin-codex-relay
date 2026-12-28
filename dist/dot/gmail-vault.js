import { createCipheriv, createDecipheriv, randomBytes, randomUUID } from 'node:crypto';
import { closeSync, constants, fstatSync, lstatSync, mkdirSync, openSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { ensure, Notice } from './core.js';
// Keep a backup of the configuration directory alone from granting mailbox access.
// A process running as this OS user can still read both files.
function privateDir(path, create = false) {
    if (create)
        mkdirSync(path, { mode: 0o700, recursive: true });
    const stat = lstatSync(path);
    ensure(stat.isDirectory() && stat.uid === process.getuid() && !(stat.mode & 0o077), '请检查 Gmail 授权目录的属主和权限（700）');
}
function read(path) {
    const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    try {
        const stat = fstatSync(fd);
        ensure(stat.isFile() && stat.uid === process.getuid() && stat.nlink === 1 &&
            !(stat.mode & 0o077) && stat.size <= 16384, '请检查 Gmail 授权文件的属主和权限（600）');
        return readFileSync(fd);
    }
    finally {
        closeSync(fd);
    }
}
function remove(path) {
    try {
        unlinkSync(path);
    }
    catch (err) {
        if (err.code !== 'ENOENT')
            throw err;
    }
}
export function gmailVault(dir, keys = join(homedir(), '.local', 'state', 'dsh-codex-relay')) {
    const file = join(dir, 'gmail.session');
    const keyFile = join(keys, 'gmail.key');
    return {
        load(clientId) {
            try {
                privateDir(dir);
                const bytes = read(file);
                privateDir(keys);
                const cipher = createDecipheriv('aes-256-gcm', read(keyFile), bytes.subarray(0, 12));
                cipher.setAAD(Buffer.from(clientId));
                cipher.setAuthTag(bytes.subarray(12, 28));
                return JSON.parse(Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString());
            }
            catch {
                throw new Notice('无法读取已保存的 Gmail 授权，请重新连接 Gmail');
            }
        },
        save(clientId, address, refresh) {
            const tmp = file + '.' + randomUUID();
            try {
                privateDir(dir);
                privateDir(keys, true);
                try {
                    writeFileSync(keyFile, randomBytes(32), { flag: 'wx', mode: 0o600 });
                }
                catch (err) {
                    if (err.code !== 'EEXIST')
                        throw err;
                }
                const iv = randomBytes(12);
                const cipher = createCipheriv('aes-256-gcm', read(keyFile), iv);
                cipher.setAAD(Buffer.from(clientId));
                const data = Buffer.concat([cipher.update(JSON.stringify({ address, refresh })), cipher.final()]);
                writeFileSync(tmp, Buffer.concat([iv, cipher.getAuthTag(), data]), { flag: 'wx', mode: 0o600 });
                renameSync(tmp, file);
            }
            catch {
                try {
                    remove(tmp);
                }
                catch { }
                throw new Notice('未能记住 Gmail，请检查本机配置和状态目录的权限');
            }
        },
        exists() {
            try {
                lstatSync(file);
                return true;
            }
            catch (err) {
                return err.code !== 'ENOENT';
            }
        },
        clear() {
            try {
                privateDir(dir);
                remove(file);
                try {
                    privateDir(keys);
                    remove(keyFile);
                }
                catch (err) {
                    if (err.code !== 'ENOENT')
                        throw err;
                }
            }
            catch {
                throw new Notice('未能完全清除 Gmail 授权，请检查本机目录权限后重试');
            }
        },
    };
}

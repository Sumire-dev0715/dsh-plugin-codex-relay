import { createHash } from 'node:crypto';
import { ensure } from './core.js';
const maxBytes = 10 * 1024 * 1024;
const chunk = 512 * 1024;
function imageType(data) {
    const head = data.subarray(0, 12).toString('hex');
    if (head.startsWith('89504e470d0a1a0a'))
        return 'image/png';
    if (head.startsWith('ffd8ff'))
        return 'image/jpeg';
    if (/^47494638(37|39)61/.test(head))
        return 'image/gif';
    if (/^52494646.{8}57454250/.test(head))
        return 'image/webp';
}
export function attachments({ files = [], emailImages = false }, direct) {
    ensure(Array.isArray(files) && files.length <= 10 && typeof emailImages === 'boolean', '每次最多 10 个附件');
    let total = 0;
    const email = [], remote = [], summary = [];
    for (const file of files) {
        const { name, data, type } = file || {};
        ensure(typeof name === 'string' && name.trim() && name.length <= 180 && !/[/\\\x00-\x1f\x7f]/.test(name), '请检查附件名称');
        ensure(typeof data === 'string' && data, '附件为空或无法读取');
        const bytes = Buffer.from(data, 'base64');
        ensure(bytes.length && bytes.toString('base64') === data, '附件编码错误');
        total += bytes.length;
        ensure(total <= maxBytes, '每次附件合计不能超过 10 MiB');
        const image = imageType(bytes);
        const viaMail = direct || (emailImages && ['image/png', 'image/jpeg', 'image/gif', 'image/webp'].includes(type));
        if (viaMail && !direct)
            ensure(image && image === type, '图片格式与内容不符，未发送');
        summary.push({ name, size: bytes.length, mail: viaMail });
        if (viaMail)
            email.push({ name, type: image || 'application/octet-stream', data });
        else
            remote.push({ name, bytes, digest: createHash('sha256').update(bytes).digest('hex') });
    }
    return { email, remote, summary };
}
// Pending data never enters SQLite. The receiver needs the original grant and the random turn ID.
export function transferQueue() {
    const entries = new Map();
    let used = 0;
    function release(id) {
        const item = entries.get(id);
        if (!item)
            return;
        clearTimeout(item.timer);
        used -= item.size;
        entries.delete(id);
    }
    return {
        release,
        clear() { for (const id of entries.keys())
            release(id); },
        reserve(files, scope) {
            const size = files.reduce((n, file) => n + file.bytes.length, 0);
            ensure(used + size <= 64 * 1024 * 1024, '待取附件过多，请稍后再发');
            return id => {
                if (!size)
                    return;
                const expires = Math.min(scope.until === null ? Infinity : scope.until, Date.now() + 3600000);
                const timer = setTimeout(() => release(id), Math.max(0, expires - Date.now())).unref();
                used += size;
                entries.set(id, { grant: scope.id, expires, files, timer, size });
            };
        },
        read(grant, id, index, offset) {
            const item = entries.get(id);
            if (!item || item.grant !== grant || Date.now() >= item.expires)
                return;
            const file = item.files[index];
            if (!file || offset < 0 || offset >= file.bytes.length || offset % chunk)
                return;
            return {
                count: item.files.length, name: file.name, size: file.bytes.length, digest: file.digest,
                data: file.bytes.subarray(offset, offset + chunk).toString('base64'),
            };
        },
    };
}

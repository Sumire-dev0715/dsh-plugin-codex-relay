import { randomUUID } from 'node:crypto';
import { ensure } from './core.js';
const base64 = text => Buffer.from(text).toString('base64');
export function encode(config, message) {
    const headers = [
        'From: ' + config.sender,
        'To: ' + config.dot,
        'Subject: ' + message.subject,
        'MIME-Version: 1.0',
    ];
    const wrap = data => data.match(/.{1,76}/g)?.join('\r\n') || '';
    const text = [
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: base64', '', wrap(base64(message.body)),
    ];
    const parts = [];
    if (message.files?.length) {
        const boundary = 'relay-' + randomUUID();
        parts.push(`Content-Type: multipart/mixed; boundary="${boundary}"`, '', '--' + boundary, ...text);
        for (const file of message.files) {
            const name = encodeURIComponent(file.name).replace(/['()*]/g, c => '%' + c.charCodeAt(0).toString(16));
            parts.push('--' + boundary, 'Content-Type: ' + file.type, "Content-Disposition: attachment; filename*=UTF-8''" + name, 'Content-Transfer-Encoding: base64', '', wrap(file.data));
        }
        parts.push('--' + boundary + '--', '');
    }
    else
        parts.push(...text);
    const raw = [...headers, ...parts].join('\r\n');
    return Buffer.from(raw).toString('base64url');
}
// The result is always rendered as a text node, never as HTML.
function plain(html) {
    const entities = { amp: '&', gt: '>', lt: '<', quot: '"', nbsp: ' ', apos: "'" };
    return html.replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
        .replace(/<(?:br|\/p|\/div|\/li)\b[^>]*>/gi, '\n')
        .replace(/<[^>]*>/g, '')
        .replace(/&(\w+|#\d+|#x[\da-f]+);/gi, (all, code) => {
        if (Object.hasOwn(entities, code))
            return entities[code];
        if (code[0] !== '#')
            return all;
        const n = Number(code.slice(1).replace(/^x/i, '0x'));
        return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : all;
    });
}
export function parseMail(mail, dot) {
    const header = name => mail.payload.headers?.find(h => h.name.toLowerCase() === name)?.value.trim() || '';
    const from = header('from').toLowerCase();
    if (from !== dot && !from.endsWith('<' + dot + '>'))
        return null;
    const texts = [], html = [];
    function visit(part) {
        if (part.filename || part.body?.attachmentId || part.mimeType === 'message/rfc822')
            return;
        if (part.body?.data && ['text/plain', 'text/html'].includes(part.mimeType)) {
            const text = Buffer.from(part.body.data, 'base64url').toString('utf8').trim();
            if (text)
                (part.mimeType === 'text/plain' ? texts : html).push(text);
        }
        for (const child of part.parts || [])
            visit(child);
    }
    visit(mail.payload);
    const content = (texts.join('\n') || plain(html.join('\n'))).trim();
    const body = content.length > 65536 ? content.slice(0, 65536) + '\n[正文过长，已截断]' : content;
    return {
        id: mail.id, thread: mail.threadId, created: Number(mail.internalDate),
        subject: header('subject').slice(0, 500), body: body || '邮件无可显示正文，请在 Gmail 查看。',
    };
}
export async function syncMail(api, store, account, dot) {
    const now = Date.now();
    const since = store.since(account) || now - 7 * 86400000;
    let page;
    do {
        const query = new URLSearchParams({
            q: 'from:' + dot + ' after:' + (Math.floor(since / 1000) - 300),
            maxResults: '50',
        });
        if (page)
            query.set('pageToken', page);
        const list = await api('messages?' + query);
        for (const { id } of list.messages || []) {
            if (store.seen(account, id))
                continue;
            const data = await api('messages/' + encodeURIComponent(id) + '?format=full');
            const mail = parseMail(data, dot);
            if (mail)
                store.receive(account, mail);
        }
        page = list.nextPageToken;
    } while (page);
    store.synced(account, now);
}
export async function send(api, config, message) {
    const response = await api('messages/send', { raw: encode(config, message) });
    ensure(response.threadId, 'Gmail 未返回会话编号，请核对已发送邮件');
    return response.threadId;
}

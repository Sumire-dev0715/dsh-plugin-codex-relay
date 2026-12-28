import test from 'node:test'
import assert from 'node:assert/strict'
import { parseMail, syncMail, send } from '../dist/dot/mail.js'
import { openStore } from '../dist/dot/store.js'

const dot = 'tester@dotmail.com'
const part = (mimeType, text) => ({ mimeType, body: { data: Buffer.from(text).toString('base64url') } })
const mail = {
  id: '123', threadId: 'thr', internalDate: '1234',
  payload: {
    headers: [{ name: 'From', value: 'Dot <' + dot + '>' }],
    parts: [{ ...part('text/plain', 'attachment'), filename: 'note' },
      part('text/html', '<script>bad</script><p>答复 &amp; 提示</p>')],
  },
}
test('Dot replies are text only, prefer plain text, accept the configured sender only', () => {
  assert.equal(parseMail(mail, dot).body, '答复 & 提示')
  assert.equal(parseMail(mail, 'other@dotmail.com'), null)
  const copy = structuredClone(mail)
  copy.payload.parts.push(part('text/plain', '正文'))
  assert.equal(parseMail(copy, dot).body, '正文')
})

test('paginated incremental Gmail sync skips duplicates', async t => {
  const db = openStore(':memory:')
  t.after(() => db.close())
  let reads = 0
  const api = async url => {
    if (url.startsWith('messages/')) { reads++; return mail }
    assert.match(url, /from%3Atester%40dotmail.com/)
    return url.includes('pageToken=two') ? { messages: [mail] } : { nextPageToken: 'two' }
  }
  await syncMail(api, db, 'account', dot)
  await syncMail(api, db, 'account', dot)
  assert.equal(reads, 1)
  assert.equal(db.view('account', 'inbox').mails.length, 1)
})

test('UTF-8 sends only to Dot', async () => {
  await send(async (url, { raw }) => {
    assert.equal(url, 'messages/send')
    const [headers, body] = Buffer.from(raw, 'base64url').toString().split('\r\n\r\n')
    assert.ok(headers.includes('To: ' + dot))
    assert.equal(Buffer.from(body, 'base64').toString(), '测试')
    return { threadId: 'abc' }
  }, { sender: 'me@example.com', dot }, { subject: '[DSH-abc] 123', body: '测试' })
})

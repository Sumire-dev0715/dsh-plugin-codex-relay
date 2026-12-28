// Loaded only by the disposable DSH child. No real Google requests.
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'

assert.ok(existsSync(join(process.env.HOME, '.disposable-remote-test')))
const original = globalThis.fetch
let subject
globalThis.fetch = async (input, options) => {
  const url = new URL(input.url || input)
  if (url.host === 'oauth2.googleapis.com') {
    assert.equal(options.body.get('code'), 'fixture')
    assert.ok(options.body.get('code_verifier'))
    return Response.json({ access_token: 'fixture', expires_in: 3600 })
  }
  if (url.host !== 'gmail.googleapis.com') return original(input, options)
  assert.equal(options.headers.Authorization, 'Bearer fixture')
  if (url.pathname.endsWith('/profile')) return Response.json({ emailAddress: 'user@example.com' })
  if (url.pathname.endsWith('/messages/send')) {
    const raw = Buffer.from(JSON.parse(options.body).raw, 'base64url').toString()
    subject = raw.match(/^Subject: (.+)$/m)[1]
    const body = Buffer.from(raw.split('\r\n\r\n')[1], 'base64').toString()
    assert.ok(body.includes('测试任务') && body.includes('client.py health'))
    return Response.json({ threadId: 'fake' })
  }
  if (url.pathname.endsWith('/messages')) return Response.json({ messages: subject ? [{ id: '123' }] : [] })
  if (url.pathname.endsWith('/messages/123')) return Response.json({
    id: '123', threadId: 'fake', internalDate: String(Date.now()),
    payload: {
      headers: [{ name: 'From', value: 'test@dotmail.com' }, { name: 'Subject', value: 'Re: ' + subject }],
      mimeType: 'text/plain', body: { data: Buffer.from('Dot 已收到任务').toString('base64url') },
    },
  })
  throw Error('unexpected Gmail route')
}

import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { google } from '../dist/dot/google.js'

test('reject stale callbacks, canceled consent and a mismatched Gmail account', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'dot-oauth-'))
  const path = join(dir, 'google.json')
  writeFileSync(path, JSON.stringify({ installed: { client_id: 'client', client_secret: 'fixture' } }))
  const gmail = google(path)
  t.after(() => { gmail.disconnect(); rmSync(dir, { recursive: true, force: true }) })
  const localFetch = globalThis.fetch
  t.mock.method(globalThis, 'fetch', async url => {
    if (url === 'https://oauth2.googleapis.com/token') return Response.json({ access_token: 'fixture', expires_in: 3600 })
    assert.equal(url, 'https://gmail.googleapis.com/gmail/v1/users/me/profile')
    return Response.json({ emailAddress: 'wrong@example.com' })
  })
  for (const code of ['', 'fixture']) {
    const login = new URL(await gmail.login('user@example.com'))
    const callback = new URL(login.searchParams.get('redirect_uri'))
    assert.equal(callback.hostname, '127.0.0.1')
    assert.equal((await localFetch(callback)).status, 400)
    callback.searchParams.set('state', login.searchParams.get('state'))
    callback.searchParams.set('code', code)
    await (await localFetch(callback)).text()
    assert.equal(gmail.status().identity, undefined)
    assert.match(gmail.status().error, code ? /不符/ : /取消/)
    assert.throws(() => gmail.api())
  }
})

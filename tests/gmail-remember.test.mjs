import test from 'node:test'
import assert from 'node:assert/strict'
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setImmediate } from 'node:timers/promises'
import { bridge } from '../dist/dot/index.js'
import { google } from '../dist/dot/google.js'
import { gmailVault } from '../dist/dot/gmail-vault.js'

const sender = 'me@example.org'
const config = { sender, dot: 'test@dotmail.com', env: 'pod' }
const secret = 'secret-test-refresh'
function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'relay-remember-'))
  const path = join(dir, 'google.json')
  const file = join(dir, 'gmail.session')
  const keys = join(dir, 'state')
  const key = join(keys, 'gmail.key')
  writeFileSync(path, JSON.stringify({ installed: { client_id: 'demo', client_secret: 'client' } }))
  const vault = gmailVault(dir, keys)
  const local = globalThis.fetch
  const response = { mailbox: sender, refreshes: [], consent: true }
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url.endsWith('/profile')) {
      assert.equal(options.headers.Authorization, 'Bearer test-access')
      return Response.json({ emailAddress: response.mailbox })
    }
    assert.equal(url, 'https://oauth2.googleapis.com/token')
    const refresh = options.body.get('refresh_token')
    if (refresh) {
      response.refreshes.push(refresh)
      if (response.refresh) return response.refresh()
    }
    return Response.json({ access_token: 'test-access', expires_in: 3600,
      refresh_token: !refresh && response.consent ? secret : undefined })
  })
  const start = () => google(path, vault)
  async function authorize(url) {
    const auth = new URL(url)
    assert.equal(auth.searchParams.get('access_type'), 'offline')
    const callback = new URL(auth.searchParams.get('redirect_uri'))
    callback.searchParams.set('state', auth.searchParams.get('state'))
    callback.searchParams.set('code', 'demo')
    await (await local(callback)).text()
  }
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return { dir, start, authorize, response, vault, file, key }
}

test('only explicit opt-in persists a confirmed account, restart verifies it and clearing the grant keeps this login', async t => {
  const { dir, start, authorize, vault, file, key, response } = fixture(t)
  const open = () => bridge(dir, () => null, start())
  let app = open()
  t.after(() => app.close())
  const run = (op, args) => app.control({ op, ...args })
  await authorize((await run('login')).url)
  await run('save', { config })
  assert.equal(vault.exists(), false)
  assert.equal(existsSync(key), false)
  app.close()
  app = open()
  assert.equal((await run('view')).connected, false)
  await authorize((await run('login', { rememberGmail: true })).url)
  assert.ok((await run('view')).savedGmail)
  for (const path of [key, file]) assert.equal(statSync(path).mode & 0o777, 0o600)
  assert.equal(readFileSync(file).includes(secret), false)
  assert.equal(readFileSync(file).includes('test-access'), false)
  assert.deepEqual(vault.load('demo'), { address: sender, refresh: secret })
  app.close()
  app = open()
  const views = await Promise.all([run('view'), run('view')])
  assert.ok(views.every(view => view.restoring && !view.connected))
  await setImmediate()
  const view = await run('view')
  assert.ok(view.connected && view.savedGmail)
  assert.equal(view.identity, sender)
  assert.doesNotMatch(JSON.stringify(view), /secret-test-refresh|test-access|client_secret/)
  assert.deepEqual(response.refreshes, [secret])
  await run('forgetGmail')
  assert.ok((await run('view')).connected)
  assert.equal(vault.exists() || existsSync(key), false)
  await assert.rejects(run('rememberGmail', { enabled: true }), /不支持/)
  await run('save', { config })
  assert.equal(vault.exists(), false)
  await run('disconnect')
  await authorize((await run('login', { rememberGmail: true })).url)
  assert.ok(vault.exists())
  await run('disconnect')
  assert.equal(vault.exists() || existsSync(key) || (await run('view')).connected, false)
})

test('first login waits for confirmation, switching and disabling forget credentials', async t => {
  const { dir, start, authorize, vault } = fixture(t)
  const app = bridge(dir, () => null, start())
  const login = async switchAccount => authorize((await app.control({ op: 'login', rememberGmail: true, switchAccount })).url)
  await login(false)
  assert.equal(vault.exists(), false)
  await app.control({ op: 'save', config })
  assert.ok(vault.exists())
  await login(true)
  assert.equal(vault.exists(), false)
  await app.control({ op: 'save', config })
  assert.ok(vault.exists())
  app.close(true)
  assert.equal(vault.exists(), false)
})

test('transient network failure preserves the grant, rotated refresh tokens survive, revocation clears them', async t => {
  const { start, vault, response } = fixture(t)
  vault.save('demo', sender, secret)
  const gmail = start()
  response.refresh = () => { throw Error('offline') }
  await gmail.restore(sender)
  assert.ok(vault.exists())
  assert.match(gmail.status().error, /连接 Google/)
  assert.throws(() => gmail.api(sender))
  const now = Date.now()
  t.mock.method(Date, 'now', () => now + 31000)
  response.refresh = () => Response.json({ access_token: 'test-access', expires_in: 3600, refresh_token: 'rotated' })
  await gmail.restore(sender)
  assert.equal(gmail.status().identity, sender)
  assert.equal(vault.load('demo').refresh, 'rotated')
  gmail.close()
  response.refresh = () => Response.json({ error: 'invalid_grant' }, { status: 400 })
  await gmail.restore(sender)
  assert.match(gmail.status().error, /重新连接 Gmail/)
  assert.equal(vault.exists(), false)
  assert.throws(() => gmail.api(sender))
})

test('no silent account substitution or late restore after disconnect', async t => {
  const { start, vault, response } = fixture(t)
  vault.save('demo', sender, secret)
  await start().restore('other@example.com')
  assert.equal(response.refreshes.length, 0)
  response.mailbox = 'other@example.com'
  const gmail = start()
  await gmail.restore(sender)
  assert.match(gmail.status().error, /不符/)
  assert.equal(vault.exists(), false)
  response.mailbox = sender
  vault.save('demo', sender, secret)
  const other = start()
  const pending = other.restore(sender)
  other.disconnect()
  await pending
  assert.equal(other.status().identity, undefined)
  assert.equal(vault.exists(), false)
})

test('missing offline grant is reported without losing the session', async t => {
  const { start, authorize, response, vault } = fixture(t)
  response.consent = false
  const gmail = start()
  await authorize(await gmail.login(sender, true))
  assert.equal(gmail.status().identity, sender)
  assert.match(gmail.status().error, /离线授权/)
  assert.equal(gmail.status().rememberGmail || vault.exists(), false)
  gmail.close()
})

test('reject changed OAuth client, unsafe permissions, tampering and linked credentials', t => {
  const { vault, file, key } = fixture(t)
  vault.save('demo', sender, secret)
  assert.throws(() => vault.load('changed'))
  chmodSync(key, 0o644)
  assert.throws(() => vault.load('demo'))
  chmodSync(key, 0o600)
  const data = readFileSync(file)
  data[30] ^= 1
  writeFileSync(file, data)
  assert.throws(() => vault.load('demo'))
  rmSync(file)
  symlinkSync(key, file)
  assert.throws(() => vault.load('demo'))
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { bridge } from '../dist/dot/index.js'
import { openStore } from '../dist/dot/store.js'
import { message, settings } from '../dist/dot/core.js'

const config = { sender: 'owner@example.com', dot: 'test@dotmail.com', env: 'pod', repo: 'old/tools' }
const gmail = { disconnect() {}, status: () => ({}) }
const id = '3'.repeat(32)
test('cloud task uses a versioned client installed outside any checkout', () => {
  const { body } = message(settings(config), { chat: 'demo', id, until: 1010, prompt: 'health' })
  assert.ok(body.includes('python3 -I /workspace/.dsh-codex-relay/client.py health'))
  assert.ok(body.includes('reply --turn ' + id))
  assert.ok(!body.includes(config.repo) && !body.includes('DSH_REMOTE_KEY'))
})

for (const legacy of ['history.sqlite', 'conversations.sqlite']) {
  test('import ' + legacy + ' once, retain old files and preserve per-account history', async t => {
    const dir = mkdtempSync(join(tmpdir(), 'relay-migrate-'))
    t.after(() => rmSync(dir, { recursive: true, force: true }))
    const file = join(dir, legacy)
    if (legacy === 'history.sqlite') {
      writeFileSync(join(dir, 'settings.json'), JSON.stringify(config))
      const old = openStore(file)
      const account = JSON.stringify(config)
      old.begin(account, { root: '/work', id: 'g' }, { id, prompt: 'task' })
      old.sent(id, 'thread')
      old.deliver('g', id, 'reply')
      old.receive(account, { id: '1', subject: id, thread: 'thread', body: 'mail', created: 42 })
      old.close()
    } else {
      const db = new DatabaseSync(file)
      db.exec(`
        CREATE TABLE settings(sender, dot, env, repo);
        CREATE TABLE chats(id, root, sender, dot, env, repo, title, target);
        CREATE TABLE turns(id, chat, grantId, prompt, status, thread, answer, created);
        CREATE TABLE inbox(id, sender, dot, subject, thread, body, received);
      `)
      const { sender, dot, env, repo } = config
      db.prepare('INSERT INTO settings VALUES(?,?,?,?)').run(sender, dot, env, repo)
      db.prepare("INSERT INTO chats VALUES('demo','/work',?,?,?,?,'task','')").run(sender, dot, env, repo)
      db.prepare("INSERT INTO turns VALUES(?,'demo','g','task','sent','thread','reply',1)").run(id)
      db.prepare("INSERT INTO inbox VALUES('1',?,?,?,'thread','mail',42)").run(sender, dot, id)
      db.close()
    }
    const before = readFileSync(file)
    for (let i = 0; i < 2; i++) {
      const app = bridge(dir, () => undefined, gmail)
      try {
        const view = await app.control({ op: 'view' })
        assert.deepEqual(view.config, settings(config))
        assert.equal(view.chats.length, 1)
        const detail = await app.control({ op: 'view', selected: view.chats[0].id })
        assert.equal(detail.turns[0].answer, 'reply')
        assert.equal(detail.mails[0].body, 'mail')
      } finally { app.close() }
    }
    assert.deepEqual(readFileSync(file), before)
  })
}

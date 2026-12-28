import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { client, health, setupScript, setupPrompt } from '../dist/cloud.js'

test('setup verifies downloads and is repeatable without clobbering previous installations', t => {
  const dir = mkdtempSync(join(tmpdir(), 'relay-install-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const source = readFileSync('skills/dsh-remote-tools/client.py')
  const digest = createHash('sha256').update(source).digest('hex')
  const script = setupScript('0.5.0', digest)
  assert.ok(script.includes(client))
  assert.match(script, /refs\/tags\/v0\.5\.0/)
  assert.ok(setupPrompt(script).includes(health))
  assert.doesNotMatch(script, /DSH_REMOTE_KEY|PRIVATE KEY/)
  const run = () => spawnSync('bash', ['-c', script.replace('/workspace/', dir + '/')
    .replace(/https:\/\/raw\.githubusercontent\.com\/[^"]+/, 'file://' + dir + '/download')], { encoding: 'utf8' })
  const dest = client.replace('/workspace/', dir + '/')
  writeFileSync(join(dir, 'download'), source)
  assert.equal(run().status, 0)
  assert.deepEqual(readFileSync(dest), source)
  writeFileSync(join(dir, 'download'), 'bad')
  assert.equal(run().status, 0)
  writeFileSync(dest, 'previous version')
  assert.notEqual(run().status, 0)
  assert.equal(readFileSync(dest, 'utf8'), 'previous version')
})

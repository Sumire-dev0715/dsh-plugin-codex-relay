import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { digest, download, file, tag, repository, health } from '../dist/cloud.js'
import { message } from '../dist/dot/core.js'

test('first and continued requests use a versioned public file, with verification before health', () => {
  assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'), digest)
  assert.equal(tag, 'v' + JSON.parse(readFileSync('package.json')).version)
  const turn = { chat: 'demo', id: 'example', until: 123, prompt: '你好' }
  for (const chat of [null, { task: 'original' }]) {
    const { body } = message({ env: 'pod' }, turn, chat)
    assert.ok(body.includes(repository) && body.includes(download) && body.includes(digest))
    assert.ok(body.indexOf(digest) < body.indexOf(health))
    assert.match(body, /禁止执行未校验/)
    assert.doesNotMatch(body, /安装脚本|DSH_REMOTE_KEY/)
    assert.ok(body.includes('指定工具仓库') === !chat)
    if (chat) assert.match(body, /仅继续原 Codex 对话 original/)
  }
})

test('continuous Dot tasks check the specific grant, not just a null deadline', () => {
  const turn = { chat: 'demo', id: 'example', until: null, grantId: 'unique-id', prompt: 'hello' }
  for (const chat of [null, { task: 'original' }]) {
    const { body } = message({ env: 'pod' }, turn, chat)
    assert.match(body, /until 为 null 且 grantId 等于 unique-id/)
  }
})

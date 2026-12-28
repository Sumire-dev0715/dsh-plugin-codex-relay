import test from 'node:test'
import assert from 'node:assert/strict'
import { readLetter } from '../ui/letter.js'

const subject = 'Re: [DSH-aabb] ' + 'c'.repeat(32)
const failure = '本次任务已按要求停止。'
const reason = '失败原因：pod 云环境缺少 /workspace/.dsh-codex-relay/client.py，无法启动健康检查。'

test('show the reason and keep task details, signature and quoted prompt in the original', () => {
  const body = [failure, '', '任务 ID：01234567-89ab-cdef-0123-456789abcdef', '链接：https://chatgpt.com/codex/test',
    '', reason, '', '---', '由 ChatGPT 中的个人助理 dot 发送。', '', 'On Monday, user@example.com wrote:', '> 请新建对话'].join('\r\n')
  const mail = readLetter({ subject, body })
  assert.equal(mail.body, failure + '\n\n' + reason)
  assert.equal(mail.original, body)
  assert.match(mail.title, /缺少 client\.py/)
  assert.match(mail.notice, /任务已停止/)
  assert.match(mail.hint, /公开工具仓库/)
})

test('never infer failure from a quote, subject or progress message', () => {
  for (const header of ['On Mon, user@example.com wrote:', '于周一，某人写道：', '> 原邮件']) {
    const body = '任务已启动。若回传失败，将通知你。\n\n' + header + '\n> ' + failure + '\n> ' + reason
    const mail = readLetter({ subject: failure, body })
    assert.equal(mail.title, failure)
    assert.equal(mail.body, '任务已启动。若回传失败，将通知你。')
    assert.equal(mail.notice, '')
    assert.equal(mail.original, body)
  }
})

test('keep plain replies, single quoted lines and metadata-only messages readable', () => {
  for (const body of ['任务已完成。\n\n> 单行示例', '链接：https://chatgpt.com/codex/test', '命令输出\n---\n<script>']) {
    const mail = readLetter({ subject, body })
    assert.equal(mail.body, body)
    assert.equal(mail.original, '')
    assert.equal(mail.notice, '')
  }
  assert.equal(readLetter({ subject, body: failure }).notice, failure)
})

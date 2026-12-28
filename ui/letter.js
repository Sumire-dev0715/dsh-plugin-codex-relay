import { client } from '../src/cloud.js'

// Presentation only. Keep the original message available, including quoted requests.
const generatedSubject = /\[(?:DSH-[a-f0-9]+|Dot)\] [a-f0-9]{32}/i
const metadata = /^(?:任务(?:名称|名|\s*ID)|(?:任务|对话)?链接)\s*[：:]\s*(?:DSH-\S+|[a-f\d-]{16,}|https:\/\/chatgpt\.com\/\S+)$/i

function replyText(raw) {
  const lines = raw.split('\n')
  const end = lines.findIndex((line, i) =>
    /^(?:由\s*ChatGPT\s*中的个人助理\s*dot\s*发送[。.]?|On .+ wrote:|[在于].+写道[：:])$/i.test(line.trim())
    || (i > 0 && !lines[i - 1].trim() && /^>/.test(line) && /^>/.test(lines[i + 1])))
  const reply = end < 0 ? lines : lines.slice(0, end)
  if (end >= 0) {
    while (reply.length && /^(?:---?)?$/.test(reply.at(-1).trim())) reply.pop()
  }
  return reply.filter(line => !metadata.test(line.trim())).join('\n').trim().replace(/\n{3,}/g, '\n\n')
}

export function readLetter(mail) {
  const raw = mail.body.replace(/\r\n?/g, '\n').trim()
  const body = replyText(raw)
  const subject = generatedSubject.test(mail.subject) ? '' : mail.subject?.trim()
  const first = body.split('\n', 1)[0]
  const stopped = /^(?:本次)?任务(?:已(?:按要求)?停止|执行失败|已失败|已终止)(?:[。！!，,：:\s]|$)/.test(first)
  const missing = stopped && body.split('\n').some(line =>
    line.includes(client) && /缺少|找不到|缺失|不存在/.test(line))
  const summary = missing ? '任务已停止，云环境缺少 client.py' : first
  return {
    ...mail,
    subject,
    title: subject || summary || '查看邮件',
    body: body || raw,
    original: body && body !== raw ? mail.body : '',
    notice: stopped ? summary.slice(0, 120) : '',
    hint: missing ? '请检查云任务能否读取公开工具仓库或访问 raw.githubusercontent.com，再发送追问。' : '',
  }
}

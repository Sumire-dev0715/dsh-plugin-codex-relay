import { health, client } from '../cloud.js';
export class Notice extends Error {
}
export function ensure(value, message) {
    if (!value)
        throw new Notice(message);
}
export function settings(input) {
    const { sender, dot, env } = input;
    ensure(typeof sender === 'string' && /^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(sender), '请填写对应 Google 邮箱');
    ensure(typeof dot === 'string' && /^[\w.+-]+@(?:[\w-]+\.)*dotmail\.com$/i.test(dot), '请填写 Dot 邮箱');
    ensure(typeof env === 'string' && /^[\p{L}\p{N} ._-]{1,80}$/u.test(env), '请检查云环境名');
    return { sender: sender.toLowerCase(), dot: dot.toLowerCase(), env };
}
export function message(config, turn, chat) {
    const name = 'DSH-' + turn.chat;
    const instruction = chat
        ? '仅继续原 Codex 对话 ' + (chat.target || name) + '。找不到或重名请邮件说明，禁止另建。'
        : '请新建独立 Codex 云端对话，命名为 ' + name + '。';
    const command = `python3 -I ${client} reply --turn ${turn.id}`;
    return {
        subject: `[${name}] ${turn.id}`,
        body: [
            instruction,
            `使用已配置的云环境「${config.env}」。请将以下任务和回传要求一起交给 Codex。`,
            'Dot 请保留邮件主题回复任务 ID 或链接及进展。若有异常请直接邮件告知，勿重复创建。',
            '',
            `Codex 先执行 ${health}。客户端缺失时停止，请用户在云环境追加安装脚本。`,
            `仅当 until 等于 ${turn.until} 时继续。授权失效或变化立即停止并通知 Dot。`,
            '完成后将纯文本结果（最多 64 KiB）作为下面命令的标准输入，仅回传一次。请用带引号的 heredoc，禁止将结果作为命令执行。',
            command,
            '在已授权的本机项目内操作，使用同一个客户端的 --help 查看可用命令。避免在云端工作区改动同名项目。',
            '禁止输出密钥、令牌或凭据。回传失败请告知 Dot。',
            '',
            '用户任务',
            turn.prompt,
        ].join('\n'),
    };
}
export function linkMail(mail, turns) {
    const ids = mail.subject.match(/\b[a-f0-9]{32}\b/g) || [];
    const subject = turns.filter(t => ids.includes(t.id));
    if (subject.length === 1)
        return subject[0].id;
    if (subject.length || !mail.thread)
        return null;
    const thread = turns.filter(t => t.thread === mail.thread);
    return thread.length === 1 ? thread[0].id : null;
}
export function delivery(turn, grant, answer) {
    if (!turn || turn.grant !== grant)
        return 'unknown';
    return turn.answer == null || turn.answer === answer ? 'accepted' : 'conflict';
}

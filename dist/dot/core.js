import { repository, prepare, client } from '../cloud.js';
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
export const efforts = ['Low', 'Medium', 'High', 'XHigh', 'Max', 'Ultra', 'Persistent'];
export function normalizeEffort(value) {
    const index = ['低', '中', '高', '超高'].indexOf(value);
    return index < 0 ? value : efforts[index];
}
export const isAstra = model => /^(?:gpt[- ]?)?6\.3[ -]+astra$/i.test(model.trim());
export function preferences({ model = '', effort = '' }) {
    ensure(typeof model === 'string' && model.length <= 64 && /^[A-Za-z0-9 ._+()-]*$/.test(model)
        && (!model.trim() || /^[A-Za-z0-9]/.test(model.trim())), '请填写模型名称，例如 GPT-6.3 Astra');
    const level = normalizeEffort(effort);
    ensure(level === '' || efforts.includes(level), '请检查推理强度');
    ensure(level !== 'Persistent' || isAstra(model), 'Persistent 需指定 GPT-6.3 Astra');
    return { model: model.trim(), effort: level };
}
function preferenceLines({ model, effort }) {
    const choices = [model && '模型「' + model + '」', effort && '推理强度「' + effort + '」'].filter(Boolean);
    if (!choices.length)
        return [];
    return [
        'Dot 请在提交本轮任务前为 Codex 设置' + choices.join('、') + '，未指定的选项保持原样。',
        '请在邮件中注明实际设置。无法设置或确认时请明确说明，沿用当前设置继续，勿为切换模型另建对话。',
    ];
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
            ...(chat ? [] : ['请指定工具仓库 ' + repository + '，供 Codex 获取连接客户端。仅创建一次。']),
            ...preferenceLines(turn),
            `使用已配置的云环境「${config.env}」。请将以下任务和回传要求一起交给 Codex。`,
            'Dot 请保留邮件主题回复任务 ID 或链接及进展。若有异常请直接邮件告知，勿重复创建。',
            '',
            prepare,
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

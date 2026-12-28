import { randomUUID } from 'node:crypto';
import { followJob } from './native-job.js';
import { check, Problem } from './config.js';
export function matches(ctx, session, mode) {
    const spec = ctx.permissionPresets.resolve(mode);
    return ctx.permissionPresets.current(session) === mode && spec.sandbox === mode &&
        spec.approval === (mode === 'danger-full-access' ? 'never' : 'ask');
}
// A maintenance session preserves DSH file observations. No chat turn or model request.
export function maintenance(ctx, root, mode) {
    async function open() {
        const { id: agentPreset } = await ctx.agentPresets.resolve();
        const handle = await ctx.agents.create({
            sessionId: 'remote-' + randomUUID(),
            meta: { cwd: root, agentPreset },
            setup: async (child) => {
                await ctx.agentPresets.mount(child, agentPreset);
            },
        });
        try {
            ctx.permissionPresets.set(handle.agent.session, mode);
            return handle;
        }
        catch (error) {
            await handle.dispose();
            throw error;
        }
    }
    // DSH rejects overlapping runMaintenance calls on the same agent.
    // Preserve the file observation history while a shell command is running.
    const sessions = new Map();
    return {
        async run(name, args, signal, output) {
            const lane = name === 'bash' ? 'command' : 'files';
            if (!sessions.has(lane)) {
                sessions.set(lane, open().catch((e) => {
                    sessions.delete(lane);
                    throw e;
                }));
            }
            const { agent } = await sessions.get(lane);
            return agent.runMaintenance(async (stop) => {
                const lifetime = AbortSignal.any([signal, stop]);
                lifetime.throwIfAborted();
                check(agent.session.header.cwd === root && matches(ctx, agent.session, mode), 'session_policy_mismatch', 403);
                const batch = await ctx.agents.withInitiator(agent, () => ctx.tools.execute({
                    agent,
                    signal: lifetime,
                    calls: [
                        { type: 'tool-call', id: 'remote-' + randomUUID(), name, arguments: JSON.stringify(args) },
                    ],
                }));
                const r = batch.results[0]?.result;
                if (!r || r.isError) {
                    const code = String(r?.error?.code ?? r?.error?.info?.code ?? 'denied_or_unavailable')
                        .replace(/[^a-zA-Z0-9_-]/g, '')
                        .slice(0, 60);
                    throw new Problem(422, 'dsh_' + name + '_' + code);
                }
                if (name === 'bash') {
                    const v = r.value;
                    if (v?.kind === 'promoted' || v?.kind === 'background') {
                        const jobs = ctx.get?.('jobs');
                        if (jobs?.readAt && output) {
                            return followJob(jobs, v.jobId, agent.id, lifetime, output);
                        }
                        jobs?.kill(v.jobId, agent.id, 'remote deadline');
                        throw new Problem(504, 'command_outcome_unknown');
                    }
                    check(v?.kind === 'foreground' && !v.timedOut && !v.aborted, 'command_outcome_unknown', 504);
                    check(!v.sandbox?.denied && !v.sandbox?.runnerFailed, 'sandbox_denied', 403);
                    return { exitCode: v.exitCode, signal: v.signal, stdout: v.stdout, stderr: v.stderr };
                }
                return r.value;
            });
        },
        async close() {
            await Promise.all(Array.from(sessions.values(), async (handle) => (await handle).dispose()));
        },
    };
}

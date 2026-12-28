import { check, Problem } from './config.js';
// Follow the *same* DSH process after promotion. Neither its ID nor the owner
// comes from the HTTP caller. readAt leaves DSH's own consuming cursor intact.
export async function followJob(jobs, id, owner, signal, output) {
    let offset = 0;
    function drain() {
        const { chunks, next, lossy } = jobs.readAt(id, offset, owner);
        offset = next;
        output(chunks.map((chunk) => chunk.text).join(''), lossy);
    }
    function stop() {
        try {
            jobs.kill(id, owner, 'remote command stopped');
        }
        catch {
            // A disposed session may already have removed the job. Check via wait.
        }
    }
    signal.addEventListener('abort', stop, { once: true });
    if (signal.aborted)
        stop();
    let settled = false;
    try {
        drain();
        for (;;) {
            // Keep a waiter attached so DSH treats the settlement as collected.
            const view = await jobs.wait(id, 750, owner);
            settled = view.status !== 'running' && view.status !== 'stopping';
            drain();
            if (!settled)
                continue;
            check(view.status === 'completed', 'command_outcome_unknown', 504);
            check(!view.detail?.includes('[sandbox:'), 'sandbox_denied', 403);
            return { exitCode: view.exitCode ?? null, signal: null };
        }
    }
    catch (error) {
        if (!settled)
            stop();
        if (error instanceof Problem)
            throw error;
        throw new Problem(504, 'command_outcome_unknown');
    }
    finally {
        signal.removeEventListener('abort', stop);
        if (settled) {
            try {
                jobs.remove(id, owner);
            }
            catch { /* DSH may already have collected it. */ }
        }
    }
}

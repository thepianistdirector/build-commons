import { fork } from 'node:child_process';
import { createPublicKey, type KeyObject } from 'node:crypto';
import { once } from 'node:events';
import { pathToFileURL } from 'node:url';
import { startLessonMirror, type LocalMirror } from './mirror-http.js';

// Always run the built-in replica entry point. Only the public verification
// key crosses IPC. No recipe, path or command selects what is executed.
export async function forkMirror(key: KeyObject): Promise<LocalMirror> {
  const child = fork(new URL('./mirror-process.js', import.meta.url), [], {
    env: {}, execArgv: [], stdio: ['ignore', 'ignore', 'ignore', 'ipc']
  });
  const exited = once(child, 'exit');
  try {
    const ready = once(child, 'message', { signal: AbortSignal.timeout(5000) });
    child.send(key.export({ type: 'spki', format: 'pem' }));
    const [url] = await ready;
    if (typeof url !== 'string') throw new Error('Missing endpoint');
    return {
      url,
      async close() {
        if (child.connected) child.disconnect();
        await exited;
      }
    };
  } catch (error) {
    if (child.connected) child.disconnect();
    throw error;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href && process.send) {
  process.once('message', async pem => {
    if (typeof pem !== 'string') return;
    const server = await startLessonMirror(createPublicKey(pem));
    process.once('disconnect', () => void server.close());
    if (process.connected) process.send?.(server.url);
    else await server.close();
  });
}

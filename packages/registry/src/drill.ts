import { createHash, type KeyObject } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import { isDeepStrictEqual } from 'node:util';
import { pathToFileURL } from 'node:url';
import { frameLessonData, type Lesson, lessonOperation, parseLesson, replayLesson, suggestChange } from '@build-commons/core';
import { generateDeletionToken } from './index.js';
import { issueLesson } from './lesson-mirror.js';
import type { LocalMirror } from './mirror-http.js';
import { createReference, writeArchive } from './offline.js';
import { forkMirror } from './mirror-process.js';

export interface Terminal {
  print(line: string): void;
  ask(prompt: string): Promise<string>;
}

// Only fixed, non-sensitive messages may cross the terminal boundary.
export class DeliveryError extends Error {}

async function request(server: LocalMirror, path: string, body?: object, expected = 200) {
  if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(server.url)) throw new Error('Expected loopback');
  const response = await fetch(server.url + path, {
    redirect: 'error', signal: AbortSignal.timeout(3500),
    ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  });
  if (response.status !== expected) throw new Error('Unexpected receipt');
  return response.json();
}

async function readExact(server: LocalMirror, version: number, expected: ReturnType<typeof parseLesson>) {
  const rows = await request(server, '/search/' + expected.order);
  const found = parseLesson(await request(server, '/lessons/' + version));
  if (!isDeepStrictEqual(found, expected) || !isDeepStrictEqual(rows, [{ version, lesson: expected }])) {
    throw new Error('Lesson identity mismatch');
  }
  return found;
}

async function verifyAbsent(server: LocalMirror) {
  for (const version of [1, 2]) {
    const body = await request(server, '/lessons/' + version, undefined, 404);
    if (body !== null) throw new Error('Expected null lookup');
  }
  for (const order of ['ascending', 'mixed']) {
    const rows = await request(server, '/search/' + order);
    if (!Array.isArray(rows) || rows.length) throw new Error('Expected empty results');
  }
}

export async function runDrill(
  io: Terminal,
  start: (key: KeyObject) => Promise<LocalMirror>,
  archive?: ReturnType<typeof writeArchive>,
  transfer?: { source: Lesson; verify(lesson: Lesson): void }
) {
  const source = transfer?.source ?? { format: 'commons.pagination/1', fixture: 'distinct', order: 'ascending', cursor: 'pair' };
  let rejected = false;
  try {
    parseLesson({ ...source, authorEmail: 'synthetic@example.org' });
  } catch {
    rejected = true;
  }
  if (!rejected) throw new Error('Unexpected identity field accepted');
  io.print('Rejected locally · author field removed. Review this fixed synthetic lesson.');
  const lesson = parseLesson(source);
  io.print(frameLessonData(lesson));
  const code = createHash('sha256').update(JSON.stringify(lesson)).digest('hex').slice(0, 8);
  const consent = await io.ask(`Type ${code} to share with two local replicas, challenge and withdraw. Enter cancels: `);
  if (consent !== code) {
    io.print('Cancelled before starting any replicas.');
    return;
  }

  const key = generateDeletionToken();
  const issuer = issueLesson(lesson, key);
  let kept = false;
  let challenge: ReturnType<typeof issuer.challenge> | undefined;
  if (archive && await io.ask('Type keep to retain this lesson, public verification key and signed notices after withdrawal. Enter skips: ') === 'keep') {
    try {
      await archive.saveReference(createReference(issuer));
    } catch {
      throw new DeliveryError('Reference not saved. Use a fresh output directory. No replicas started.');
    }
    kept = true;
  }
  const servers: LocalMirror[] = [];
  try {
    const a = await start(issuer.publicKey);
    servers.push(a);
    const b = await start(issuer.publicKey);
    servers.push(b);
    if (a.url === b.url) throw new Error('Replicas must be independent');
    io.print('Second developer · both feeds sort equal times by decreasing ID.');
    for (const server of servers) {
      await request(server, '/notices', issuer.release);
      const found = await readExact(server, 1, lesson);
      const target = { order: 'mixed', fixedSnapshot: true, uniqueIds: true, nullableTimes: false };
      const input = { lesson: found, target };
      const remote = await request(server, '/analyze', { name: 'recipe.match', input });
      const result = lessonOperation('recipe.match', input);
      if (!('decision' in result) || !('proof' in result) || !result.proof ||
          JSON.stringify(remote) !== JSON.stringify(result)) throw new Error('Inconsistent analysis');
      if (result.decision !== 'adapt' || result.proof.expected !== 'BAC' || result.proof.actual !== 'BC') {
        throw new Error('Expected a counterexample');
      }
      io.print(frameLessonData({ found, proof: result.proof }));
    }
    transfer?.verify({ ...lesson, order: 'mixed', fixture: 'tie' });
    io.print('Reject the transfer · BC instead of BAC. B offline for this delivery (simulated).');
    challenge = issuer.challenge('mixed');
    await request(a, '/notices', challenge);
    await verifyAbsent(a);
    // Hold B back deliberately. A stale replica cannot establish fresh status.
    const stale = await request(b, '/status');
    if (!stale || typeof stale !== 'object' || !('sequence' in stale) || stale.sequence !== 1) throw new Error('Replicas share state');
    await request(b, '/notices', challenge);
    await verifyAbsent(b);
    io.print('B caught up. Both replicas hide version 1. Review the suggested correction.');
    const local = parseLesson({ ...lesson, order: 'mixed' });
    const next = parseLesson({ ...local, cursor: suggestChange(local).cursor });
    transfer?.verify({ ...next, fixture: 'tie' });
    io.print(frameLessonData({ next, proof: replayLesson({ ...next, fixture: 'tie' }) }));
    if (await io.ask('Type mixed to share this correction locally. Enter withdraws instead: ') !== 'mixed') return;
    const fix = issuer.correct(next);
    for (const server of servers) {
      await request(server, '/notices', fix);
      const found = await readExact(server, 2, next);
      const check = replayLesson({ ...found, fixture: 'tie' });
      if (check.actual !== 'BAC' || check.verdict !== 'pass') {
        throw new Error('Failed correction');
      }
    }
    io.print('A and B verified BAC. The local key holder now withdraws the lesson.');
  } finally {
    const notice = issuer.withdraw(key);
    try {
      const results = await Promise.allSettled(servers.map(async server => {
        await request(server, '/notices', notice);
        // Quarantine also hides both reads. Check the terminal transition itself.
        const status = await request(server, '/status');
        if (!isDeepStrictEqual(status, { sequence: 4, state: 'withdrawn' })) {
          throw new Error('Missing withdrawal receipt');
        }
        await verifyAbsent(server);
      }));
      const uncertain = results.some(result => result.status === 'rejected');
      // A broken terminal must not prevent a retained copy from receiving evidence.
      let bulletinFailed = false;
      if (kept && archive) {
        try {
          await archive.saveBulletin(challenge, notice);
        } catch {
          bulletinFailed = true;
        }
      }
      if (uncertain) {
        const detail = bulletinFailed ? ' Bulletin not saved.' : '';
        throw new DeliveryError('Withdrawal uncertain.' + detail + ' Treat unconfirmed replicas as unknown.');
      }
      if (servers.length === 2) {
        try {
          io.print('A and B returned 404 for both versions and empty searches. Other offline copies remain unknown.');
        } catch (error) {
          if (bulletinFailed) throw new DeliveryError('Withdrawal confirmed. Bulletin not saved. Terminal output failed.');
          throw error;
        }
      }
      if (bulletinFailed) throw new DeliveryError('Bulletin not saved. The retained copy has no withdrawal evidence.');
    } finally {
      await Promise.all(servers.map(server => server.close()));
    }
  }
}

async function main() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) throw new Error('Terminal required');
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 2 || args[0] !== '--offline' || !args[1])) throw new Error();
  const archive = args[1] ? writeArchive(args[1]) : undefined;
  const tty = createInterface({ input: process.stdin, output: process.stdout, historySize: 0 });
  try {
    await runDrill({ print: line => console.log(line), ask: prompt => tty.question(prompt) }, forkMirror, archive);
  } finally {
    tty.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    if (error instanceof DeliveryError) console.error(error.message);
    else console.error('Drill stopped. Treat unconfirmed replicas as unknown.');
    process.exitCode = 2;
  });
}

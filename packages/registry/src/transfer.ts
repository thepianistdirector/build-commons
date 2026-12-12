import { execFileSync } from 'node:child_process';
import { isAbsolute } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import {
  captureLesson, inspectChange, type Lesson, parseLesson, replayLesson, suggestChange
} from '@build-commons/core';
import { DeliveryError, runDrill, type Terminal } from './drill.js';
import { forkMirror } from './mirror-process.js';
import { readLocalDocument, writeArchive } from './offline.js';

const evaluator = fileURLToPath(new URL('../../../examples/pagination/replay.py', import.meta.url));

function verifyBoth(input: Lesson, io: Terminal) {
  const lesson = parseLesson(input);
  const expected = replayLesson(lesson);
  // Only the repository's isolated evaluator is executable. Local observations,
  // arbitrary paths, commands, environment credentials and agent text stay out.
  const python = process.env.BUILD_COMMONS_PYTHON;
  if (python !== undefined && !isAbsolute(python)) throw new Error('Expected an absolute Python path');
  const result = execFileSync(python ?? 'python3', ['-I', evaluator], {
    input: JSON.stringify(lesson), env: {}, timeout: 5000, maxBuffer: 4096, encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe']
  });
  if (!isDeepStrictEqual(JSON.parse(result), expected)) throw new Error('Evaluator disagreement');
  io.print(`SQLite and TypeScript · ${expected.actual} · expected ${expected.expected} · ${expected.verdict}`);
}

export async function transfer(
  observation: unknown, io: Terminal, start: Parameters<typeof runDrill>[1], archive?: ReturnType<typeof writeArchive>
) {
  const minimal = captureLesson(observation);
  if (minimal.order !== 'ascending') throw new Error('Expected an ascending source');
  io.print('1 · Reproduce a split tie, then check the proposed local fix.');
  verifyBoth(minimal, io);
  const change = inspectChange(minimal, suggestChange(minimal));
  if (!change.acceptable) throw new Error('Unverified adaptation');
  verifyBoth(change.next, io);
  io.print('2 · Share only the synthetic case. Challenge it where the ID order is reversed.');
  await runDrill(io, start, archive, {
    source: change.next,
    verify: lesson => verifyBoth(lesson, io)
  });
}

async function main() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) throw new Error('Terminal required');
  const [tracePath, directory, ...extra] = process.argv.slice(2);
  if (extra.length) throw new Error('Unexpected arguments');
  const observation = tracePath ? await readLocalDocument(tracePath) : {
    times: [10, 10, 11], pageSize: 1, cursor: 'time', order: 'ascending',
    fixedSnapshot: true, uniqueIds: true
  };
  const tty = createInterface({ input: process.stdin, output: process.stdout, historySize: 0 });
  try {
    await transfer(observation, {
      print: line => console.log(line), ask: prompt => tty.question(prompt)
    }, forkMirror, directory ? writeArchive(directory) : undefined);
  } finally {
    tty.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    const known = ['Invalid local trace', 'Expected an ascending source', 'No supported failure',
      'Evaluator disagreement', 'Terminal required', 'Expected an absolute Python path'];
    console.error(error instanceof DeliveryError || known.includes(error?.message) ? error.message : 'Check the trace, Python with SQLite and output path.');
    if (!(error instanceof DeliveryError)) {
      console.error('Transfer stopped. Treat any unconfirmed replicas as unknown.');
    }
    process.exitCode = 2;
  });
}

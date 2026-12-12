import { constants, open, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { pathToFileURL } from 'node:url';
import { captureLesson, parseIntegerDocument, frameLessonData, inspectChange, lessonBundle, suggestChange } from '@build-commons/core';

interface LocalIO {
  print(line: string): void;
  confirm(code: string): Promise<boolean>;
}

async function read(path: string) {
  const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.size > 4096) throw new Error('Invalid file');
    const bytes = Buffer.alloc(4097);
    const read = await file.read(bytes, 0, bytes.length, 0);
    if (read.bytesRead !== stat.size) throw new Error('File changed');
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, read.bytesRead));
  } finally {
    await file.close();
  }
}

const exclusive = { flag: 'wx', mode: 0o600 };

export async function runExchange(args: string[], io: LocalIO) {
  const [command, file, third, fourth] = args;
  if (command === 'review' && fourth === '--evidence') throw new Error('Invalid arguments');
  if (!file || !third || third === '--evidence' || args.length > 4) throw new Error('Invalid arguments');
  const source = await read(file);
  const capture = command === 'capture';
  const lesson = capture ? captureLesson(parseIntegerDocument(source)) : JSON.parse(source);
  if (command === 'suggest' && args.length === 3) {
    const proposal = suggestChange(lesson);
    await writeFile(third, JSON.stringify(proposal, null, 2) + '\n', exclusive);
    io.print('Local proposal created. Review before use.');
    return;
  }

  const review = command === 'review' && !!fourth;
  const exporting = (command === 'export' || capture) && (args.length === 3 || fourth === '--evidence');
  if (!review && !exporting) throw new Error('Invalid arguments');
  const proposal = review ? await read(third) : undefined;
  const change = proposal === undefined ? undefined : inspectChange(lesson, JSON.parse(proposal));
  if (change) {
    io.print(frameLessonData(change));
    if (!change.acceptable) throw new Error('Incompatible proposal');
  }
  const files = lessonBundle(change?.next ?? lesson, exporting && fourth === '--evidence');
  io.print(frameLessonData(files));
  const code = createHash('sha256').update(JSON.stringify(files)).digest('hex').slice(0, 8);
  if (!await io.confirm(code)) {
    io.print('Cancelled. Nothing written.');
    return;
  }
  if (source !== await read(file) || (review && proposal !== await read(third))) {
    throw new Error('Stale preview');
  }
  const target = review ? fourth : third;
  await mkdir(target, { mode: 0o700 });
  for (const [name, content] of Object.entries(files)) {
    await writeFile(join(target, name), content, exclusive);
  }
  io.print('New local copy created. Your original is unchanged.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runExchange(process.argv.slice(2), {
    print: line => console.log(line),
    async confirm(code) {
      if (!process.stdin.isTTY || !process.stdout.isTTY) return false;
      const tty = createInterface({ input: process.stdin, output: process.stdout, historySize: 0 });
      try {
        return await tty.question(`Type ${code} to save these files locally. Enter cancels: `) === code;
      } finally {
        tty.close();
      }
    }
  }).catch(error => {
    const message = error instanceof Error ? error.message : '';
    const known = ['Invalid local trace', 'No supported failure', 'Invalid lesson', 'Invalid proposal', 'Stale proposal', 'Stale preview', 'Incompatible proposal'];
    console.error(known.includes(message) ? message : 'Check arguments and use a fresh output path.');
    process.exitCode = 2;
  });
}

import { frameLessonData, replayLesson } from '@build-commons/core';

async function run() {
  const chunks: Buffer[] = [];
  let bytes = 0;
  for await (const chunk of process.stdin) {
    bytes += chunk.length;
    if (bytes > 4096) throw new Error();
    chunks.push(chunk);
  }
  const data = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks));
  process.stdout.write(frameLessonData(replayLesson(JSON.parse(data))) + '\n');
}

run().catch(() => {
  process.stderr.write('Invalid lesson\n');
  process.exitCode = 2;
});

import { frameLessonData, lessonOperation } from '@build-commons/core';

async function analyze() {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    size += chunk.length;
    if (size > 4096) throw new Error();
    chunks.push(chunk);
  }
  const input = JSON.parse(new TextDecoder('utf8', { fatal: true }).decode(Buffer.concat(chunks)));
  const operation = process.argv[2] ?? '';
  console.log(frameLessonData(lessonOperation(operation, input)));
}

analyze().catch(() => {
  console.error('Invalid lesson operation');
  process.exitCode = 2;
});

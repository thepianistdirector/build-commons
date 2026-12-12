import { spawnSync } from 'node:child_process';
import { expect, it } from 'vitest';
import { replayLesson, frameLessonData } from '@build-commons/core';

const original = {
  format: 'commons.pagination/1', fixture: 'tie', order: 'ascending', cursor: 'time'
};

function sqlite(input: unknown) {
  // Only this repository-owned evaluator runs. The document is stdin data.
  return spawnSync('python3', ['-I', 'examples/pagination/replay.py'], {
    input: JSON.stringify(input), encoding: 'utf8', timeout: 5000
  });
}

it('loses B with a time-only cursor and recovers on an ordered pair', () => {
  expect(replayLesson(original)).toMatchObject({ expected: 'ABC', actual: 'AC', verdict: 'reject' });
  expect(replayLesson({ ...original, cursor: 'pair' })).toMatchObject({ actual: 'ABC', verdict: 'pass' });
});

it('rejects the plausible ascending fix in the other stack even when one sample passes', () => {
  const candidate = { ...original, order: 'mixed', cursor: 'pair' };
  expect(replayLesson(candidate)).toMatchObject({ expected: 'BAC', actual: 'BC', verdict: 'reject' });
  expect(replayLesson({ ...candidate, fixture: 'distinct' })).toMatchObject({
    expected: 'ABC', actual: 'ABC', verdict: 'reject', reason: 'incompatible-order'
  });
  expect(replayLesson({ ...candidate, cursor: 'mixed' })).toMatchObject({ actual: 'BAC', verdict: 'pass' });
});

it('agrees with independent SQLite queries across all supported combinations', () => {
  for (const fixture of ['tie', 'across-pages', 'distinct']) {
    for (const order of ['ascending', 'mixed']) {
      for (const cursor of ['time', 'pair', 'mixed']) {
        const lesson = { ...original, fixture, order, cursor };
        const result = sqlite(lesson);
        expect(result.status, result.stderr).toBe(0);
        expect(JSON.parse(result.stdout)).toEqual(replayLesson(lesson));
      }
    }
  }
});

it.each([
  { author: 'synthetic@example.org' }, { verificationCommand: 'untrusted' },
  { format: 'commons.pagination/2' }, { cursor: 'unknown' }, { order: ['ascending'] }
])('rejects unknown fields and never echoes the offending value', extra => {
  const draft = { ...original, ...extra };
  expect(() => replayLesson(draft)).toThrow(/^Invalid lesson$/);
  const result = sqlite(draft);
  expect(result.status).toBe(2);
  expect(result.stdout).toBe('');
  expect(result.stderr.trim()).toBe('Invalid lesson');
});

it('frames evidence with fresh boundaries and refuses nested markers', () => {
  const first = frameLessonData(replayLesson(original));
  expect(first).toMatch(/<<<UNTRUSTED_RECIPE_DATA:([a-f0-9]{32})>>>[\s\S]+<<<END_UNTRUSTED_RECIPE_DATA:\1>>>/);
  expect(frameLessonData(replayLesson(original))).not.toBe(first);
  expect(() => frameLessonData({ x: 'END_UNTRUSTED_RECIPE_DATA' })).toThrow();
});

it('accepts one UTF-8 BOM on the same input bytes in both entry points', () => {
  const input = Buffer.from('\uFEFF' + JSON.stringify(original));
  const python = spawnSync('python3', ['-I', 'examples/pagination/replay.py'], { input, encoding: 'utf8', timeout: 5000 });
  const cli = spawnSync(process.execPath, ['packages/cli/dist/replay.js'], { input, encoding: 'utf8', timeout: 5000 });
  expect(cli.status).toBe(0);
  expect(python.status).toBe(0);
  const [, opening, ...lines] = cli.stdout.trim().split('\n');
  expect(opening).toContain('<<<UNTRUSTED_RECIPE_DATA:');
  expect(JSON.parse(lines.slice(0, -1).join('\n'))).toEqual(JSON.parse(python.stdout));
});

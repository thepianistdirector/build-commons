import { expect, it } from 'vitest';
import { captureLesson, replayLesson, lessonBundle } from '@build-commons/core';

const trace = {
  times: [10001, 10008, 10008, 10012], pageSize: 2,
  fixedSnapshot: true, uniqueIds: true, order: 'mixed', cursor: 'pair'
};

it('minimizes any split tie to a reproducing fixture without the original values', () => {
  const lesson = captureLesson(trace);
  expect(lesson).toEqual({ format: 'commons.pagination/1', fixture: 'tie', order: 'mixed', cursor: 'pair' });
  expect(replayLesson(lesson)).toMatchObject({ actual: 'BC', expected: 'BAC', verdict: 'reject' });
  const files = JSON.stringify(lessonBundle(lesson, true));
  for (const time of trace.times) expect(files).not.toContain(String(time));
  expect(captureLesson({ ...trace, times: [5, 5], pageSize: 1 })).toEqual(lesson);
});

it('finds a later page boundary and refuses to invent failures', () => {
  expect(captureLesson({ ...trace, times: [1, 2, 3, 4, 4], cursor: 'time' }).cursor).toBe('time');
  for (const change of [
    { cursor: 'mixed' }, { times: [1, 1, 2, 2] }, { pageSize: 10 },
    { times: [1, 2, 3] }, { times: [1, 1, 2, 3] }
  ]) {
    expect(() => captureLesson({ ...trace, ...change })).toThrow('No supported failure');
  }
});

it('fails closed on unexpected metadata, ambiguity or unsupported assumptions', () => {
  for (const change of [
    { authorEmail: 'synthetic@example.org' }, { times: [3, 2, 2] }, { times: [0, null, null] },
    { times: [1.1, 1.1] }, { times: [1, 2 ** 54] }, { pageSize: 0 }, { pageSize: -1 },
    { uniqueIds: false }, { fixedSnapshot: false }, { order: 'unknown' },
    { times: Array(1025).fill(1) }, { times: [] }, { code: 'untrusted' }
  ]) expect(() => captureLesson({ ...trace, ...change })).toThrow(/^Invalid local trace$/);
});

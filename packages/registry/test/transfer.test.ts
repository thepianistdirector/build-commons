import { expect, it } from 'vitest';
import { transfer } from '../src/transfer.js';
import { startLessonMirror } from '../src/mirror-http.js';

const observation = { times: [10001, 10008, 10008], pageSize: 2, order: 'ascending',
  cursor: 'time', uniqueIds: true, fixedSnapshot: true };

it('checks one minimized observation against both engines throughout a signed correction', async () => {
  const log: string[] = [];
  await transfer(observation, {
    print: line => log.push(line),
    ask: async prompt => prompt.match(/[a-f0-9]{8}/)?.[0] ?? 'mixed'
  }, startLessonMirror);
  const text = log.join('\n');
  expect(text).toContain('SQLite and TypeScript · AC');
  expect(text).toContain('SQLite and TypeScript · ABC');
  expect(text).toContain('SQLite and TypeScript · BC');
  expect(text).toContain('SQLite and TypeScript · BAC');
  expect(text).toContain('A and B returned 404');
  expect(text).not.toMatch(/10001|10008|example.org/);
});

it('can refuse before any local replica or reference is created', async () => {
  let starts = 0;
  await transfer(observation, { print() {}, ask: async () => '' }, async key => {
    starts++;
    return startLessonMirror(key);
  });
  expect(starts).toBe(0);
});

it('rejects personal fields and unrelated traces before any output or interaction', async () => {
  const io = { print() { throw new Error('unexpected output'); }, ask: async () => '' };
  await expect(transfer({ ...observation, email: 'test@example.org' }, io, startLessonMirror))
    .rejects.toThrow('Invalid local trace');
  await expect(transfer({ ...observation, order: 'mixed' }, io, startLessonMirror))
    .rejects.toThrow('Expected an ascending source');
});

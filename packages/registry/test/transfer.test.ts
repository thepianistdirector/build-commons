import { expect, it, vi } from 'vitest';
import { transfer } from '../src/transfer.js';
import { startLessonMirror } from '../src/mirror-http.js';

const observation = { times: [10001, 10008, 10008], pageSize: 2, order: 'ascending',
  cursor: 'time', uniqueIds: true, fixedSnapshot: true };

it('checks one minimized observation against both engines throughout a signed correction', async () => {
  const { forkMirror } = await import('../dist/mirror-process.js');
  const log: string[] = [];
  await transfer(observation, {
    print: line => log.push(line),
    ask: async prompt => prompt.match(/[a-f0-9]{8}/)?.[0] ?? 'mixed'
  }, forkMirror);
  const text = log.join('\n');
  expect(text).toContain('SQLite and TypeScript · AC');
  expect(text).toContain('SQLite and TypeScript · ABC');
  expect(text).toContain('SQLite and TypeScript · BC');
  expect(text).toContain('SQLite and TypeScript · BAC');
  expect(text).toContain('A and B returned 404');
  for (const line of log) {
    if (!line.startsWith('NOTICE:')) {
      expect(line).not.toMatch(/10001|10008|example\.org/);
      continue;
    }
    const [notice, opening, ...payload] = line.split('\n');
    const nonce = /^<<<UNTRUSTED_RECIPE_DATA:([0-9a-f]{32})>>>$/.exec(opening!)?.[1];
    expect(nonce).toBeDefined();
    expect(payload.pop()).toBe(`<<<END_UNTRUSTED_RECIPE_DATA:${nonce}>>>`);
    expect(notice).not.toMatch(/10001|10008|example\.org/);
    expect(JSON.stringify(JSON.parse(payload.join('\n')))).not.toMatch(/10001|10008|example\.org/);
  }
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

it('refuses a false tie at the local document boundary', async () => {
  const { readLocalDocument } = await import('../src/offline.js');
  const { mkdtempSync, writeFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const file = join(mkdtempSync(join(tmpdir(), 'lesson-')), 'observation.json');
  writeFileSync(file, JSON.stringify({ ...observation, times: [1, 1], pageSize: 1 })
    .replace('[1,1]', '[1,1.0000000000000001]'));
  await expect(readLocalDocument(file)).rejects.toThrow('Invalid local trace');
});

it('rejects a relative interpreter override before invoking an evaluator', async () => {
  vi.stubEnv('BUILD_COMMONS_PYTHON', 'relative/python3');
  try {
    await expect(transfer(observation, { print() {}, ask: async () => '' }, startLessonMirror))
      .rejects.toThrow('Expected an absolute Python path');
  } finally {
    vi.unstubAllEnvs();
  }
});

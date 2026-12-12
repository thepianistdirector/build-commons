import { mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { generateDeletionToken, hashDeletionToken } from '../src/index.js';
import { issueLesson } from '../src/lesson-mirror.js';
import { createReference, checkOffline, writeArchive } from '../src/offline.js';
import { runDrill } from '../src/drill.js';
import { startLessonMirror } from '../src/mirror-http.js';

const source = { format: 'commons.pagination/1', order: 'ascending', cursor: 'pair', fixture: 'distinct' };

function session() {
  const key = generateDeletionToken();
  const issuer = issueLesson(source, key);
  const reference = createReference(issuer);
  const bulletin = { challenge: issuer.challenge('mixed'), withdrawal: issuer.withdraw(key) };
  return { key, publicKey: issuer.publicKey, reference, bulletin };
}

it('a kept reference can learn about a counterexample without contacting anyone', () => {
  const { key, reference, bulletin } = session();
  expect(checkOffline(reference)).toEqual({ status: 'unknown' });
  expect(checkOffline(reference, bulletin)).toMatchObject({
    status: 'withdrawn', proof: { actual: 'BC', expected: 'BAC' }
  });
  const bytes = JSON.stringify({ reference, bulletin });
  expect(bytes).not.toContain(key);
  expect(bytes).not.toContain(hashDeletionToken(key));
  expect(JSON.stringify(bulletin)).not.toContain('lesson');
});

it.each([
  [2, '2.5'], [2, '2.0000000000000001'], [4, '4.0000000000000001']
] as const)('checks receipt %i independently on disk and via HTTP (%s)', async (sequence, replacement) => {
  const { spawnSync } = await import('node:child_process');
  const { writeFileSync } = await import('node:fs');
  const { publicKey, reference, bulletin } = session();
  const dir = mkdtempSync(join(tmpdir(), 'receipts-'));
  const ref = join(dir, 'reference.json');
  const file = join(dir, 'bulletin.json');
  const original = JSON.stringify(sequence === 2 ? bulletin.challenge : bulletin.withdrawal);
  const changed = original.replace('"sequence":' + sequence, '"sequence":' + replacement);
  expect(changed).not.toBe(original);
  const challenge = sequence === 2 ? changed : JSON.stringify(bulletin.challenge);
  const withdrawal = sequence === 4 ? changed : JSON.stringify(bulletin.withdrawal);
  writeFileSync(ref, JSON.stringify(reference));
  writeFileSync(file, '{"challenge":' + challenge + ',"withdrawal":' + withdrawal + '}');
  const result = spawnSync(process.execPath, ['packages/registry/dist/offline.js', ref, file],
    { encoding: 'utf8', timeout: 5000 });
  expect(result.status, result.stderr).toBe(0);
  const verified = JSON.parse(result.stdout.split('\n').slice(2, -3).join('\n'));
  if (sequence === 2) expect(verified).toEqual({ status: 'withdrawn' });
  else expect(verified).toMatchObject({ status: 'disputed' });

  const server = await startLessonMirror(publicKey);
  const post = async (body: string) => (await fetch(server.url + '/notices', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body
  })).status;
  try {
    expect(await post(JSON.stringify(reference.release))).toBe(200);
    expect(await post(challenge)).toBe(sequence === 2 ? 422 : 200);
    expect(await post(withdrawal)).toBe(sequence === 4 ? 422 : 200);
    const status = await (await fetch(server.url + '/status')).json();
    expect(status).toMatchObject({ state: sequence === 2 ? 'withdrawn' : 'quarantined' });
  } finally {
    await server.close();
  }
});

it('a challenge alone cannot claim freshness and a signed withdrawal takes priority', () => {
  const { reference, bulletin } = session();
  const other = session();
  expect(checkOffline(reference, { challenge: bulletin.challenge })).toMatchObject({ status: 'disputed' });
  expect(checkOffline(reference, { withdrawal: bulletin.withdrawal, challenge: other.bulletin.challenge }))
    .toEqual({ status: 'withdrawn' });
  expect(checkOffline(reference, other.bulletin)).toEqual({ status: 'unknown' });
  expect(checkOffline(reference, { withdrawal: bulletin.challenge })).toEqual({ status: 'unknown' });
  expect(() => checkOffline({ ...reference, release: other.reference.release }, bulletin)).toThrow();
});

it('only writes the local reference after separate consent, preserving any earlier export', async () => {
  const root = mkdtempSync(join(tmpdir(), 'offline-'));
  const dir = join(root, 'kept');
  const ask = async (text: string) => text.match(/[a-f0-9]{8}/)?.[0] ?? '';
  await runDrill({ ask, print() {} }, startLessonMirror, writeArchive(dir));
  expect(readdirSync(root)).toEqual([]);
  await runDrill({
    ask: async prompt => prompt.includes('keep') ? 'keep' : ask(prompt),
    print() {}
  }, startLessonMirror, writeArchive(dir));
  expect(readdirSync(dir).sort()).toEqual(['bulletin.json', 'reference.json']);
  const read = (file: string) => JSON.parse(readFileSync(join(dir, file), 'utf8'));
  const reference = read('reference.json');
  expect(checkOffline(reference, read('bulletin.json'))).toMatchObject({ status: 'withdrawn' });
  await expect(writeArchive(dir).saveReference(reference)).rejects.toThrow();
  expect(read('reference.json')).toEqual(reference);
});

it('reports uncertain delivery even when saving the bulletin also fails', async () => {
  const ask = async (text: string) => text.includes('keep') ? 'keep' : text.match(/[a-f0-9]{8}/)?.[0] ?? '';
  const archive = {
    async saveReference() {},
    async saveBulletin() { throw new Error('write failed'); }
  };
  // A closed listener cannot acknowledge withdrawal.
  const run = runDrill({ ask, print() {} }, async key => {
    const server = await startLessonMirror(key);
    await server.close();
    return { url: server.url, async close() {} };
  }, archive);
  await expect(run).rejects.toThrow('Withdrawal uncertain. Bulletin not saved. Treat unconfirmed replicas as unknown.');
});

it('distinguishes a reference collision from a partial delivery', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'existing-'));
  const ask = async (text: string) => text.includes('keep') ? 'keep' : text.match(/[a-f0-9]{8}/)?.[0] ?? '';
  await expect(runDrill({ ask, print() {} }, startLessonMirror, writeArchive(dir)))
    .rejects.toThrow('Reference not saved');
  expect(readdirSync(dir)).toEqual([]);
});

it('reports both confirmed withdrawals when the local bulletin cannot be saved', async () => {
  const output: string[] = [];
  const ask = async (text: string) => text.includes('keep') ? 'keep' : text.match(/[a-f0-9]{8}/)?.[0] ?? '';
  const attempt = runDrill({ ask, print: line => output.push(line) }, startLessonMirror, {
    async saveReference() {},
    async saveBulletin() { throw new Error('write failed'); }
  });
  await expect(attempt).rejects.toThrow('Bulletin not saved');
  expect(output.join(' ')).toContain('A and B returned 404');
});

it('saves a verifiable withdrawal even when the terminal fails at confirmation', async () => {
  const dir = join(mkdtempSync(join(tmpdir(), 'output-')), 'kept');
  const ask = async (text: string) => text.includes('keep') ? 'keep' : text.match(/[a-f0-9]{8}/)?.[0] ?? '';
  const print = (line: string) => {
    if (line.includes('A and B returned 404')) throw new Error('terminal unavailable');
  };
  await expect(runDrill({ ask, print }, startLessonMirror, writeArchive(dir))).rejects.toThrow('terminal unavailable');
  const read = (name: string) => JSON.parse(readFileSync(join(dir, name), 'utf8'));
  expect(checkOffline(read('reference.json'), read('bulletin.json'))).toMatchObject({ status: 'withdrawn' });
});

it('reports both failures if neither the bulletin nor the confirmation can be delivered', async () => {
  const ask = async (text: string) => text.includes('keep') ? 'keep' : text.match(/[a-f0-9]{8}/)?.[0] ?? '';
  const print = (line: string) => {
    if (line.includes('A and B returned 404')) throw new Error('terminal unavailable');
  };
  await expect(runDrill({ ask, print }, startLessonMirror, {
    async saveReference() {},
    async saveBulletin() { throw new Error('write failed'); }
  })).rejects.toThrow('Withdrawal confirmed. Bulletin not saved. Terminal output failed.');
});

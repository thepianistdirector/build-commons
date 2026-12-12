import { mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { runExchange } from '../src/exchange.js';

function setup() {
  const dir = mkdtempSync(join(tmpdir(), 'commons-'));
  const file = join(dir, 'source.json');
  const proposal = join(dir, 'proposal.json');
  const out = join(dir, 'out');
  const draft = { format: 'commons.pagination/1', order: 'mixed', cursor: 'pair', fixture: 'tie' };
  writeFileSync(file, JSON.stringify(draft));
  return { file, proposal, out, draft };
}

const yes = { print() {}, confirm: async () => true };

it('requires review, writes a sibling, and leaves manual changes and prior outputs intact', async () => {
  const { file, proposal, out, draft } = setup();
  await runExchange(['suggest', file, proposal], yes);
  const args = ['review', file, proposal, out];
  await runExchange(args, { ...yes, confirm: async () => false });
  expect(existsSync(out)).toBe(false);
  await runExchange(args, yes);
  expect(JSON.parse(readFileSync(join(out, 'lesson.json'), 'utf8')).cursor).toBe('mixed');
  expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual(draft);
  await expect(runExchange(args, yes)).rejects.toThrow();
});

it('rechecks both files after the confirmation prompt', async () => {
  for (const which of ['source', 'proposal']) {
    const { file, proposal, out } = setup();
    await runExchange(['suggest', file, proposal], yes);
    const confirm = async () => {
      writeFileSync(which === 'source' ? file : proposal, '{}');
      return true;
    };
    await expect(runExchange(['review', file, proposal, out], { ...yes, confirm })).rejects.toThrow();
    expect(existsSync(out)).toBe(false);
  }
});

it('requires consent for export, rejects extra fields, and keeps optional evidence separate', async () => {
  const { file, out, draft } = setup();
  const args = ['export', file, out, '--evidence'];
  writeFileSync(file, JSON.stringify({ ...draft, authorEmail: 'synthetic@example.org' }));
  await expect(runExchange(args, yes)).rejects.toThrow('Invalid lesson');
  expect(existsSync(out)).toBe(false);
  writeFileSync(file, JSON.stringify(draft));
  await runExchange(args, { ...yes, confirm: async () => false });
  expect(existsSync(out)).toBe(false);
  await runExchange(args, yes);
  expect(existsSync(join(out, 'evidence.csv'))).toBe(true);
});

it('rejects a personal field, then previews and saves only a synthetic reproducer', async () => {
  const { file, out } = setup();
  const args = ['capture', file, out];
  const trace = { times: [81234, 81234], pageSize: 1, order: 'ascending', cursor: 'time',
    uniqueIds: true, fixedSnapshot: true };
  const output: string[] = [];
  const io = { ...yes, print: (line: string) => output.push(line) };
  writeFileSync(file, JSON.stringify({ ...trace, authorEmail: 'synthetic@example.org' }));
  await expect(runExchange(args, io)).rejects.toThrow('Invalid local trace');
  expect(output).toEqual([]);
  expect(existsSync(out)).toBe(false);
  writeFileSync(file, JSON.stringify(trace));
  await runExchange(args, { ...io, confirm: async () => false });
  expect(existsSync(out)).toBe(false);
  await runExchange(args, io);
  for (const line of output) {
    if (!line.startsWith('NOTICE:')) {
      expect(line).not.toMatch(/81234|example\.org/);
      continue;
    }
    const [notice, opening, ...payload] = line.split('\n');
    const nonce = /^<<<UNTRUSTED_RECIPE_DATA:([0-9a-f]{32})>>>$/.exec(opening!)?.[1];
    expect(nonce).toBeDefined();
    expect(payload.pop()).toBe(`<<<END_UNTRUSTED_RECIPE_DATA:${nonce}>>>`);
    expect(notice).not.toMatch(/81234|example\.org/);
    expect(JSON.stringify(JSON.parse(payload.join('\n')))).not.toMatch(/81234|example\.org/);
  }
  expect(JSON.parse(readFileSync(join(out, 'lesson.json'), 'utf8'))).toEqual({
    format: 'commons.pagination/1', fixture: 'tie', order: 'ascending', cursor: 'time'
  });
});

it('rejects a rounded tie before previewing or writing anything', async () => {
  const { file, out } = setup();
  const output: string[] = [];
  writeFileSync(file, '{"times":[1,1.0000000000000001],"pageSize":1,"order":"ascending","cursor":"time","fixedSnapshot":true,"uniqueIds":true}');
  await expect(runExchange(['capture', file, out], { ...yes, print: line => output.push(line) }))
    .rejects.toThrow('Invalid local trace');
  expect(output).toEqual([]);
  expect(existsSync(out)).toBe(false);
});

it('requires an output path before the evidence flag', async () => {
  const { file } = setup();
  const confirm = async () => { throw new Error('Unexpected prompt'); };
  await expect(runExchange(['export', file, '--evidence'], { ...yes, confirm })).rejects.toThrow('Invalid arguments');
});

it('rejects the evidence flag as the review destination before preview or consent', async () => {
  const { file, proposal } = setup();
  await runExchange(['suggest', file, proposal], yes);
  const io = {
    print() { throw new Error('Unexpected preview'); },
    async confirm() { throw new Error('Unexpected consent'); }
  };
  await expect(runExchange(['review', file, proposal, '--evidence'], io)).rejects.toThrow('Invalid arguments');
  expect(existsSync('--evidence')).toBe(false);
});

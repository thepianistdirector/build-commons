import { createHash } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import { pathToFileURL } from 'node:url';
import { CreateRecipeInputSchema, SearchQuerySchema, wrapUntrustedRecipe } from '@build-commons/core';
import { generateDeletionToken, hashDeletionToken, type RecipeStore } from './index.js';
import { createMemoryRecipeStore } from './memory-store.js';

interface Session {
  write(line: string): void;
  ask(prompt: string): Promise<string>;
  now(): number;
}

type Row = { time: number; id: string };

// The evaluator knows the expected order independently of the recipe.
// It never interprets the template or a submitted verification command.
function ordered(rows: Row[]) {
  return [...rows].sort((a, b) => a.time - b.time || a.id.localeCompare(b.id));
}

function pageIds(rows: Row[], breakTies: boolean): string {
  const sorted = ordered(rows);
  let cursor: Row | undefined;
  let result = '';
  for (const row of sorted) {
    if (!cursor || row.time > cursor.time ||
        (breakTies && row.time === cursor.time && row.id > cursor.id)) {
      result += row.id;
      cursor = row;
    }
  }
  return result;
}

async function attempt(io: Session, label: string, rows: Row[], start: number) {
  const list = rows.map(row => `(${row.time}, ${row.id})`).join(' ');
  const answer = await io.ask(`${label} feed: ${list}. All IDs in page order (letters only): `);
  const seconds = (io.now() - start) / 1000;
  const expected = ordered(rows).map(row => row.id).join('');
  const correct = answer.trim().toUpperCase() === expected;
  io.write(`${correct ? 'Pass' : 'Miss'} · expected ${expected} · ${seconds.toFixed(2)} s`);
  return { seconds, correct };
}

export async function runDemo(io: Session, store: RecipeStore) {
  io.write('Local rehearsal · two roles, fixed synthetic rows, no network or files.');
  io.write('Page size 1. Sort by time ascending, then ID ascending. Return every ID once.');
  const first = [{ time: 11, id: 'B' }, { time: 10, id: 'C' }, { time: 11, id: 'A' }];
  const scratch = await attempt(io, 'First', first, io.now());
  io.write(`Developer 1 · Time alone returns ${pageIds(first, false)}. The tied row B disappears.`);
  io.write(`Local fix · A two-part cursor returns ${pageIds(first, true)}.`);

  // Only this fixed synthetic draft can be shared. Drop the local identity
  // field by selecting the public fields, then parse again before preview.
  const draftSchema = CreateRecipeInputSchema.omit({ deletionTokenHash: true }).strict();
  const local = {
    authorEmail: 'synthetic@example.org',
    intent: 'Paginate a stable feed when timestamps tie',
    stack: ['postgres'],
    templateFiles: [{
      path: 'rule.txt',
      content: 'Keep a later time OR the same time with a greater ID. Order both ascending.'
    }],
    adaptationNotes: 'Use a fixed snapshot and unique IDs. Check for missing or repeated IDs.'
  };
  if (draftSchema.safeParse(local).success) throw new Error('Identity check failed');
  io.write('Rejected locally · unexpected authorEmail field. No write. Removing that field.');
  const draft = draftSchema.parse({
    intent: local.intent, stack: local.stack,
    templateFiles: local.templateFiles, adaptationNotes: local.adaptationNotes
  });
  const preview = JSON.stringify(draft, null, 2);
  io.write('Review the complete synthetic draft. The schema cannot detect personal details in free text.');
  io.write(preview);
  const code = createHash('sha256').update(preview).digest('hex').slice(0, 8);
  if (await io.ask(`Type ${code} to share in memory for this session only. Enter cancels: `) !== code) {
    io.write('Nothing shared.');
    return;
  }

  const key = generateDeletionToken();
  const { id } = await store.create({ ...draft, deletionTokenHash: hashDeletionToken(key) });
  const query = SearchQuerySchema.parse({ intentQuery: 'feed with tied timestamps', stackTags: ['postgres'] });
  const failures: unknown[] = [];
  try {
    io.write('Developer 2 · Finding a recipe for a different feed with tied timestamps.');
    const start = io.now();
    const [match] = await store.searchActive(query);
    if (!match || match.recipe.id !== id) throw new Error('Unexpected match');
    io.write(match.reasons.join(' · '));
    io.write(wrapUntrustedRecipe(match.recipe).framedText);
    const second = [{ time: 21, id: 'E' }, { time: 20, id: 'D' }, { time: 20, id: 'F' }];
    const reuse = await attempt(io, 'Second', second, start);
    const missing = pageIds(second, false);
    const corrected = pageIds(second, true);
    const expected = ordered(second).map(row => row.id).join('');
    if (corrected !== expected || missing === expected) throw new Error('Local check failed');
    const skipped = [...expected].filter(id => !missing.includes(id)).join('');
    io.write(`Local check · ${missing} misses ${skipped} · ${corrected} matches all ${second.length} rows`);
    if (scratch.correct && reuse.correct) {
      io.write(`Seconds saved: ${(scratch.seconds - reuse.seconds).toFixed(2)} (first minus second).`);
    } else {
      io.write('Incomplete pair · both answers must pass to compare times.');
    }
    io.write('Ordering exercise only. Practice and reading time affect this pair.');
  } catch (error) {
    failures.push(error);
  }
  try {
    const deleted = await store.deleteByToken(id, key);
    const visible = await store.getActiveById(id);
    const matches = await store.searchActive(query);
    if (!deleted || visible || matches.length) throw new Error('Withdrawal check failed');
    io.write('Deleted · lookup empty · 0 matches. Previously displayed text stays in your terminal.');
  } catch (error) {
    failures.push(error);
  }
  if (failures.length === 2) throw new AggregateError(failures, 'Session and withdrawal failed');
  if (failures.length) throw failures[0];
}

async function main() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    process.stderr.write('Interactive terminal required. Nothing shared.\n');
    process.exitCode = 2;
    return;
  }
  const terminal = createInterface({ input: process.stdin, output: process.stdout, historySize: 0 });
  try {
    await runDemo({
      write: line => console.log(line),
      ask: prompt => terminal.question(prompt),
      now: () => performance.now()
    }, createMemoryRecipeStore());
  } finally {
    terminal.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(() => {
    process.stderr.write('Demo stopped. Local session discarded.\n');
    process.exitCode = 1;
  });
}

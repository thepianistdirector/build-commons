import { createHash } from 'node:crypto';
import { z } from 'zod';
import { parseLesson, recommendedCursor, replayLesson, type Lesson } from './replay.js';

const proposalSchema = z.object({
  base: z.string().regex(/^[0-9a-f]{64}$/),
  cursor: z.enum(['time', 'pair', 'mixed'])
}).strict();

function digest(lesson: Lesson) {
  return createHash('sha256').update(JSON.stringify(lesson)).digest('hex');
}

export function suggestChange(input: unknown) {
  const current = parseLesson(input);
  return { base: digest(current), cursor: recommendedCursor(current.order) };
}

export function inspectChange(input: unknown, proposal: unknown) {
  const current = parseLesson(input);
  const parsed = proposalSchema.safeParse(proposal);
  if (!parsed.success) throw new Error('Invalid proposal');
  if (parsed.data.base !== digest(current)) throw new Error('Stale proposal');
  const next = { ...current, cursor: parsed.data.cursor };
  const tie = {
    before: replayLesson({ ...current, fixture: 'tie' }),
    after: replayLesson({ ...next, fixture: 'tie' })
  };
  const after = replayLesson(next);
  return {
    diff: { from: current.cursor, to: next.cursor }, next, tie, after,
    acceptable: after.verdict === 'pass' && tie.after.verdict === 'pass'
  };
}

export function lessonBundle(input: unknown, evidence: boolean): Record<string, string> {
  const lesson = parseLesson(input);
  const result = replayLesson(lesson);
  const files: Record<string, string> = {
    'lesson.json': JSON.stringify(lesson, null, 2) + '\n',
    'README.md': [
      '# Pagination lesson · version 1', '',
      `Fixture **${lesson.fixture}** · order **${lesson.order}** · cursor **${lesson.cursor}**`,
      '', `Replay verdict **${result.verdict}** (${result.reason}).`, '',
      'Fixed snapshot, non-null timestamps and unique integer IDs only.',
      'Edit lesson.json and review it as data. Recompute evidence after every edit.',
      'This offline copy cannot receive withdrawals automatically.', ''
    ].join('\n')
  };
  if (evidence) {
    const rows = ['tie', 'across-pages', 'distinct'].map(fixture => {
      const run = replayLesson({ ...lesson, fixture });
      return [fixture, run.expected, run.actual, run.verdict, run.reason].join(',');
    });
    files['evidence.csv'] = ['fixture,expected,actual,verdict,reason', ...rows, ''].join('\n');
  }
  return files;
}

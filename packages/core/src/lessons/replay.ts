import { z } from 'zod';
import { framePayload } from '../schema.js';

// Only identifiers for reviewed, synthetic fixtures cross the language boundary.
// No submitted SQL, executable expressions, paths, or arbitrary rows.
const schema = z.object({
  format: z.literal('commons.pagination/1'),
  fixture: z.enum(['tie', 'across-pages', 'distinct']),
  order: z.enum(['ascending', 'mixed']),
  cursor: z.enum(['time', 'pair', 'mixed'])
}).strict();

export type Lesson = z.infer<typeof schema>;

export function parseLesson(input: unknown): Lesson {
  const result = schema.safeParse(input);
  if (!result.success) throw new Error('Invalid lesson');
  return result.data;
}

export function recommendedCursor(order: Lesson['order']) {
  return order === 'ascending' ? 'pair' : 'mixed';
}

const fixtures = {
  tie: { times: [10, 10, 11], size: 1 },
  'across-pages': { times: [10, 11, 11, 11, 12], size: 2 },
  distinct: { times: [10, 11, 12], size: 1 }
};

export function replayLesson(input: unknown) {
  const { order, cursor, fixture } = parseLesson(input);
  const { times, size } = fixtures[fixture];
  const direction = order === 'ascending' ? 1 : -1;
  const rows = times.map((time, index) => ({ time, id: index + 1 }))
    .sort((a, b) => a.time - b.time || direction * (a.id - b.id));
  const ids = (page: typeof rows) => page.map(row => String.fromCharCode(64 + row.id)).join('');
  const expected = ids(rows);
  const pages: string[] = [];
  let last: (typeof rows)[number] | undefined;
  // A bad cursor can revisit a row. Bound even a non-terminating traversal.
  for (let i = 0; i <= rows.length; i++) {
    const after = last;
    const page = rows.filter(row => {
      if (!after || row.time > after.time) return true;
      if (row.time < after.time || cursor === 'time') return false;
      return cursor === 'pair' ? row.id > after.id : row.id < after.id;
    }).slice(0, size);
    if (!page.length) break;
    pages.push(ids(page));
    last = page.at(-1);
  }
  const actual = pages.join('');
  const reason = actual !== expected ? 'row-mismatch'
    : cursor !== recommendedCursor(order) ? 'incompatible-order' : 'matches';
  return { expected, actual, pages, verdict: reason === 'matches' ? 'pass' : 'reject', reason };
}

export function frameLessonData(data: object): string {
  return framePayload(JSON.stringify(data, null, 2)).framedText;
}

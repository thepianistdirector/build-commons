import { z } from 'zod';
import { parseLesson, replayLesson, type Lesson } from './replay.js';

const trace = z.object({
  times: z.array(z.number().int().safe()).min(2).max(1024),
  pageSize: z.number().int().min(1).max(1024),
  fixedSnapshot: z.literal(true),
  uniqueIds: z.literal(true),
  order: z.enum(['ascending', 'mixed']),
  cursor: z.enum(['time', 'pair', 'mixed'])
}).strict();

/** Only a trusted local caller should use this. Never forward an observation
 * to a registry, model or tool. Retain just the failure class and two enums.
 */
export function captureLesson(input: unknown): Lesson {
  const parsed = trace.safeParse(input);
  if (!parsed.success) throw new Error('Invalid local trace');
  const { times, pageSize, order, cursor } = parsed.data;
  let splitTie = false;
  for (let index = 1; index < times.length; index++) {
    const before = times[index - 1]!;
    const current = times[index]!;
    if (current < before) throw new Error('Invalid local trace');
    if (index % pageSize === 0 && before === current) splitTie = true;
  }
  // A tie entirely within a page is not evidence of this bug. Replay the
  // smallest shared synthetic case before offering any export.
  const candidate = parseLesson({ format: 'commons.pagination/1', fixture: 'tie', order, cursor });
  if (!splitTie || replayLesson(candidate).reason !== 'row-mismatch') {
    throw new Error('No supported failure');
  }
  return candidate;
}

/** Validate numeric tokens while Node still exposes their original spelling.
 * A decimal can round to an integer before a schema ever sees the value.
 */
export function parseIntegerDocument(text: string): unknown {
  return JSON.parse(text, (_key, value: unknown, context?: { source?: string }) => {
    if (typeof value === 'number' &&
        (!Number.isSafeInteger(value) || !/^-?\d+$/.test(context?.source ?? ''))) {
      throw new Error('Invalid local trace');
    }
    return value;
  });
}

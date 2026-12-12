import { z } from 'zod';
import { inspectChange, suggestChange } from './exchange.js';
import { parseLesson, replayLesson } from './replay.js';

const simple = z.object({ lesson: z.unknown() }).strict();
const adaptation = simple.extend({ proposal: z.unknown() });
const match = simple.extend({
  target: z.object({
    order: z.enum(['ascending', 'mixed']),
    fixedSnapshot: z.boolean(),
    uniqueIds: z.boolean(),
    nullableTimes: z.boolean()
  }).strict()
});

export function lessonOperation(name: string, input: unknown) {
  try {
    if (name === 'recipe.match') {
      const request = match.parse(input);
      const { target } = request;
      const source = parseLesson(request.lesson);
      const unsupported = [
        ...(!target.fixedSnapshot ? ['changing-snapshot'] : []),
        ...(!target.uniqueIds ? ['nonunique-id'] : []),
        ...(target.nullableTimes ? ['nullable-time'] : [])
      ];
      if (unsupported.length) return { decision: 'abstain', unsupported };
      const local = { ...source, order: target.order };
      const proof = replayLesson({ ...local, fixture: 'tie' });
      if (proof.verdict === 'pass') return { decision: 'inspect', local, proof };
      return { decision: 'adapt', local, proof, proposal: suggestChange(local) };
    }
    if (name === 'adaptation.diff') {
      const { lesson, proposal } = adaptation.parse(input);
      return inspectChange(lesson, proposal);
    }
    const lesson = parseLesson(simple.parse(input).lesson);
    if (name === 'example.replay') return replayLesson(lesson);
    if (name === 'counterexample.trace') {
      for (const fixture of ['tie', 'across-pages'] as const) {
        const witness = { ...lesson, fixture };
        const proof = replayLesson(witness);
        if (proof.reason === 'row-mismatch') return { witness, proof };
      }
      return { witness: null };
    }
  } catch {
    // Do not propagate schema messages, paths or unknown keys from agent input.
    throw new Error('Invalid lesson operation');
  }
  throw new Error('Unknown lesson operation');
}

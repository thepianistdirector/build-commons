import { expect, it } from 'vitest';
import { lessonOperation } from '@build-commons/core';

const lesson = { format: 'commons.pagination/1', fixture: 'distinct', order: 'ascending', cursor: 'pair' };
const target = { fixedSnapshot: true, uniqueIds: true, nullableTimes: false, order: 'mixed' };

it('declines an incompatible transfer and gives the agent a constrained correction', () => {
  const result = lessonOperation('recipe.match', { lesson, target });
  expect(result).toMatchObject({ decision: 'adapt', proposal: { cursor: 'mixed' } });
  const current = { ...lesson, order: 'mixed' };
  expect(lessonOperation('counterexample.trace', { lesson: current })).toMatchObject({
    witness: { fixture: 'tie' }, proof: { expected: 'BAC', actual: 'BC' }
  });
  if (!('proposal' in result)) throw new Error('Missing proposal');
  expect(lessonOperation('adaptation.diff', { lesson: current, proposal: result.proposal }))
    .toMatchObject({ acceptable: true, diff: { from: 'pair', to: 'mixed' } });
});

it('returns no candidate when an assumption is false or unspecified', () => {
  for (const bad of [{ fixedSnapshot: false }, { uniqueIds: false }, { nullableTimes: true }]) {
    const result = lessonOperation('recipe.match', { lesson, target: { ...target, ...bad } });
    expect(result).toMatchObject({ decision: 'abstain' });
    expect(result).not.toHaveProperty('proposal');
  }
  expect(() => lessonOperation('recipe.match', { lesson, target: {} })).toThrow();
});

it('identifies a valid transfer without inventing a counterexample', () => {
  expect(lessonOperation('recipe.match', { lesson, target: { ...target, order: 'ascending' } }))
    .toMatchObject({ decision: 'inspect' });
  expect(lessonOperation('counterexample.trace', { lesson })).toEqual({ witness: null });
  expect(lessonOperation('example.replay', { lesson })).toMatchObject({ verdict: 'pass' });
});

it('rejects unknown operations and disallows free text or hidden parameters', () => {
  expect(() => lessonOperation('publish', { lesson })).toThrow();
  expect(() => lessonOperation('example.replay', { lesson, note: 'synthetic@example.org' })).toThrow();
  expect(() => lessonOperation('recipe.match', { lesson, target: { ...target, sql: 'private' } })).toThrow();
});

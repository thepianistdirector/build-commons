import { expect, it } from 'vitest';
import { inspectChange, lessonBundle, suggestChange } from '@build-commons/core';

const source = { format: 'commons.pagination/1', order: 'mixed', cursor: 'pair', fixture: 'distinct' };

it('gives another agent a version-bound cursor change and shows the hidden tie', () => {
  const proposal = suggestChange(source);
  expect(proposal).toEqual({ base: expect.stringMatching(/^[0-9a-f]{64}$/), cursor: 'mixed' });
  const result = inspectChange(source, proposal);
  expect(result.diff).toEqual({ from: 'pair', to: 'mixed' });
  expect(result.tie.before.actual).toBe('BC');
  expect(result.tie.after.actual).toBe('BAC');
  expect(result.acceptable).toBe(true);
  expect(result.next).toEqual({ ...source, cursor: 'mixed' });
  expect(source.cursor).toBe('pair');
});

it('blocks a stale proposal after a manual edit or an incompatible change', () => {
  const proposal = suggestChange(source);
  expect(() => inspectChange({ ...source, fixture: 'tie' }, proposal)).toThrow('Stale proposal');
  expect(inspectChange(source, { ...proposal, cursor: 'time' }).acceptable).toBe(false);
  expect(() => inspectChange(source, { ...proposal, extra: 'unexpected' })).toThrow('Invalid proposal');
});

it('exports only a bounded document and selected evidence, never an identity', () => {
  const minimal = lessonBundle(source, false);
  expect(Object.keys(minimal).sort()).toEqual(['README.md', 'lesson.json']);
  expect(JSON.parse(minimal['lesson.json'])).toEqual(source);
  expect(lessonBundle(source, true)['evidence.csv']).toContain('tie,BAC,BC,reject');
  expect(() => lessonBundle({ ...source, author: 'synthetic@example.org' }, true)).toThrow('Invalid lesson');
});

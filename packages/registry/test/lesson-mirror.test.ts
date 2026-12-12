import { expect, it } from 'vitest';
import { generateDeletionToken, hashDeletionToken } from '../src/index.js';
import { createLessonMirror, issueLesson } from '../src/lesson-mirror.js';

const original = { format: 'commons.pagination/1', fixture: 'distinct', order: 'ascending', cursor: 'pair' };
const corrected = { ...original, order: 'mixed', cursor: 'mixed' };

it('quarantines a disputed transfer, replays the correction and withdraws both reads', () => {
  const key = generateDeletionToken();
  const issuer = issueLesson(original, key);
  const first = createLessonMirror(issuer.publicKey);
  const second = createLessonMirror(issuer.publicKey);
  const release = issuer.release;
  for (const mirror of [first, second]) {
    expect(mirror.accept(release)).toBe(true);
    expect(mirror.get(1)).toEqual(original);
    expect(mirror.search('ascending')).toEqual([{ version: 1, lesson: original }]);
  }
  const advisory = issuer.challenge('mixed');
  expect(first.accept(advisory)).toBe(true);
  expect(first.get(1)).toBeNull();
  expect(first.search('ascending')).toEqual([]);
  expect(first.status()).toMatchObject({ state: 'quarantined', proof: { actual: 'BC', expected: 'BAC' } });
  expect(second.get(1)).toEqual(original);
  const fix = issuer.correct(corrected);
  expect(second.accept(fix)).toBe(false);
  expect(second.accept(advisory)).toBe(true);
  for (const mirror of [first, second]) {
    expect(mirror.accept(fix)).toBe(true);
    expect(mirror.get(2)).toEqual(corrected);
    expect(mirror.get(1)).toBeNull();
    expect(mirror.search('mixed')).toHaveLength(1);
  }
  expect(() => issuer.withdraw('wrong')).toThrow();
  expect(first.get(2)).toEqual(corrected);
  const withdrawal = issuer.withdraw(key);
  for (const mirror of [first, second]) {
    expect(mirror.accept(withdrawal)).toBe(true);
    expect(mirror.get(2)).toBeNull();
    expect(mirror.search('mixed')).toEqual([]);
    expect(mirror.accept(release)).toBe(false);
    expect(mirror.accept(fix)).toBe(false);
    expect(mirror.status()).toEqual({ sequence: 4, state: 'withdrawn' });
  }
  const serialized = JSON.stringify([release, advisory, fix, withdrawal, first.status()]);
  expect(serialized).not.toContain(key);
  expect(serialized).not.toContain(hashDeletionToken(key));
});

it('can jump straight to a signed withdrawal even after missing the original', () => {
  const key = generateDeletionToken();
  const issuer = issueLesson(original, key);
  const mirror = createLessonMirror(issuer.publicKey);
  const release = issuer.release;
  const notice = issuer.withdraw(key);
  expect(mirror.accept(notice)).toBe(true);
  expect(mirror.accept(release)).toBe(false);
  expect(() => issuer.challenge('mixed')).toThrow();
  expect(() => issuer.withdraw(key)).toThrow();
  expect(() => issuer.release).toThrow();
});

it('rejects wrong signers, tampered content, bad input and stale deliveries', () => {
  const issuer = issueLesson(original, generateDeletionToken());
  const mirror = createLessonMirror(issuer.publicKey);
  const release = issuer.release;
  expect(mirror.accept(issueLesson(original, generateDeletionToken()).release)).toBe(false);
  expect(mirror.accept({ ...release, event: { ...release.event, lesson: corrected } })).toBe(false);
  expect(mirror.accept({ ...release, author: 'sample@example.org' })).toBe(false);
  expect(mirror.accept(null)).toBe(false);
  expect(mirror.accept(release)).toBe(true);
  expect(mirror.accept(release)).toBe(false);
  const row = mirror.get(1)!;
  row.cursor = 'time';
  expect(mirror.get(1)).toEqual(original);
});

it('refuses unverified releases, unsupported challenges and unrelated corrections', () => {
  const key = generateDeletionToken();
  expect(() => issueLesson({ ...original, author: 'synthetic@example.org' }, key)).toThrow();
  expect(() => issueLesson({ ...original, cursor: 'time' }, key)).toThrow();
  const issuer = issueLesson(original, key);
  expect(() => issuer.challenge('ascending')).toThrow();
  expect(() => issuer.correct(corrected)).toThrow();
  issuer.challenge('mixed');
  expect(() => issuer.correct(original)).toThrow();
  expect(() => issuer.correct({ ...corrected, fixture: 'tie' })).toThrow();
  expect(() => issuer.correct({ ...corrected, cursor: 'pair' })).toThrow();
  expect(issuer.correct(corrected).event).toMatchObject({ sequence: 3 });
});

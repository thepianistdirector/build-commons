import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const QuestSchema = z
  .object({
    id: z.string().regex(/^BC-Q\d{2}$/),
    title: z.string().min(10).max(100),
    objective: z.string().min(40),
    roadmapMilestone: z.enum(['M1', 'M2', 'M3', 'M4']),
    laddersUpTo: z.string().min(20),
    acceptanceCriteria: z.array(z.string().min(10)).min(2),
    scopePaths: z.array(z.string().min(1)).min(1),
    testCommand: z.string().startsWith('npx vitest run '),
    expectedDeliverable: z.string().min(20),
    difficulty: z.enum(['easy', 'medium', 'hard']),
    labels: z.array(z.string()).min(1),
    githubIssue: z.number().int().positive().nullable()
  })
  .strict();

const QuestFileSchema = z
  .object({
    project: z.literal('build-commons'),
    repository: z.literal('https://github.com/thepianistdirector/build-commons'),
    quests: z.array(QuestSchema).min(6).max(12)
  })
  .strict();

const file = QuestFileSchema.parse(
  JSON.parse(readFileSync(path.join(repoRoot, 'tanduna/quests.json'), 'utf8'))
);

// Paths a quest may create or edit. Protected files (review gate, model allowlist,
// workflows) are never quest scope.
const ALLOWED_SCOPE_PREFIXES = [
  'packages/core/src/detectors/',
  'packages/core/test/detectors/',
  'packages/core/src/matching/',
  'packages/core/test/matching/',
  'bench/'
];

describe('tanduna/quests.json', () => {
  it('has unique quest ids and titles', () => {
    const ids = file.quests.map((q) => q.id);
    const titles = file.quests.map((q) => q.title);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it('keeps every quest inside contributor-safe scope paths', () => {
    for (const q of file.quests) {
      for (const p of q.scopePaths) {
        expect(p.includes('..'), `${q.id}: ${p}`).toBe(false);
        expect(
          ALLOWED_SCOPE_PREFIXES.some((prefix) => p.startsWith(prefix)),
          `${q.id}: ${p} is outside allowed quest scope`
        ).toBe(true);
      }
    }
  });

  it('gives no two quests the same scope path, so parallel quests never conflict', () => {
    const seen = new Map<string, string>();
    for (const q of file.quests) {
      for (const p of q.scopePaths) {
        expect(seen.has(p), `${p} claimed by ${seen.get(p)} and ${q.id}`).toBe(false);
        seen.set(p, q.id);
      }
    }
  });

  it('points each test command at a test file inside the quest scope', () => {
    for (const q of file.quests) {
      const target = q.testCommand.slice('npx vitest run '.length).trim();
      expect(q.scopePaths, q.id).toContain(target);
      expect(target.endsWith('.test.ts'), q.id).toBe(true);
    }
  });

  it('labels every quest "quest" and marks only easy quests "good first issue"', () => {
    for (const q of file.quests) {
      expect(q.labels, q.id).toContain('quest');
      if (q.labels.includes('good first issue')) {
        expect(q.difficulty, q.id).toBe('easy');
      }
    }
  });

  it('references only contract files that exist in the repo', () => {
    for (const rel of [
      'packages/core/src/detectors/types.ts',
      'packages/core/src/schema.ts',
      'packages/core/test/detectors/helpers.ts'
    ]) {
      expect(existsSync(path.join(repoRoot, rel)), rel).toBe(true);
    }
  });
});

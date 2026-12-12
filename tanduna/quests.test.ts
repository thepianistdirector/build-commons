import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const WaveSchema = z
  .object({
    id: z.string().regex(/^W\d+$/),
    name: z.string().min(5).max(80),
    outcome: z.string().min(40),
    start: z.string().regex(ISO_DATE),
    end: z.string().regex(ISO_DATE)
  })
  .strict();

const QuestSchema = z
  .object({
    id: z.string().regex(/^BC-Q\d{2}$/),
    wave: z.string().regex(/^W\d+$/),
    size: z.enum(['S', 'M', 'L']),
    title: z.string().min(10).max(100),
    objective: z.string().min(40),
    instructions: z.array(z.string().min(20)).min(3).optional(),
    roadmapMilestone: z.enum(['M1', 'M2', 'M3', 'M4']),
    laddersUpTo: z.string().min(20),
    acceptanceCriteria: z.array(z.string().min(10)).min(2),
    scopePaths: z.array(z.string().min(1)).min(1),
    testCommand: z.string().startsWith('npx vitest run '),
    expectedDeliverable: z.string().min(20),
    difficulty: z.enum(['easy', 'medium', 'hard']),
    dependsOn: z.array(z.string().regex(/^BC-Q\d{2}$/)),
    labels: z.array(z.string()).min(1),
    githubIssue: z.number().int().positive().nullable()
  })
  .strict();

const QuestFileSchema = z
  .object({
    project: z.literal('build-commons'),
    repository: z.literal('https://github.com/thepianistdirector/build-commons'),
    quarter: z.object({ start: z.string().regex(ISO_DATE), end: z.string().regex(ISO_DATE) }).strict(),
    waves: z.array(WaveSchema).min(1).max(16),
    quests: z.array(QuestSchema).min(6).max(80)
  })
  .strict();

const file = QuestFileSchema.parse(
  JSON.parse(readFileSync(path.join(repoRoot, 'tanduna/quests.json'), 'utf8'))
);

const byId = new Map(file.quests.map((q) => [q.id, q]));
const waveIndex = new Map(file.waves.map((w, i) => [w.id, i]));
const DAY_MS = 86_400_000;

// Paths a quest may create or edit. Protected files (review gate, model allowlist,
// workflows, migrations, this quest file) are never quest scope.
const ALLOWED_SCOPE_PREFIXES = [
  'packages/core/src/',
  'packages/core/test/',
  'packages/registry/src/',
  'packages/registry/test/',
  'packages/cli/src/',
  'packages/cli/test/',
  'packages/mcp-server/src/',
  'packages/mcp-server/test/',
  'bench/'
];
// Single files a quest may edit, matched exactly (never as a prefix).
const ALLOWED_SCOPE_FILES = ['packages/mcp-server/package.json', 'docs/quickstart.md'];

function isAllowedScopePath(p: string): boolean {
  return ALLOWED_SCOPE_FILES.includes(p) || ALLOWED_SCOPE_PREFIXES.some((prefix) => p.startsWith(prefix));
}

// Privacy canary suites are protected once added: only the quest that creates each file
// may list it, and no other quest may claim anything under the canary directory.
const CANARY_DIR = 'packages/core/test/canaries/';
const CANARY_CREATORS: Record<string, string> = {
  'packages/core/test/canaries/corpus.ts': 'BC-Q17',
  'packages/core/test/canaries/leak-canaries.test.ts': 'BC-Q17',
  'packages/core/test/canaries/injection-canaries.test.ts': 'BC-Q83'
};

/** A scope path must be canonical, so aliases such as `a/./b` cannot evade path checks. */
function isCanonicalPath(p: string): boolean {
  return (
    /^[A-Za-z0-9._@-]+(?:\/[A-Za-z0-9._@-]+)*$/.test(p) &&
    p.split('/').every((seg) => seg !== '.' && seg !== '..')
  );
}

/** Why `questId` may not claim `p` as a canary path, or null when it may. */
function canaryViolation(questId: string, p: string): string | null {
  if (!isCanonicalPath(p)) return `${p} is not a canonical relative path`;
  if (p.startsWith(CANARY_DIR) && CANARY_CREATORS[p] !== questId) {
    return `${p} is a reserved canary path`;
  }
  return null;
}

/** Every quest that must be merged before `id`, directly or transitively. */
function ancestors(id: string, seen = new Set<string>()): Set<string> {
  for (const dep of byId.get(id)?.dependsOn ?? []) {
    if (!seen.has(dep)) {
      seen.add(dep);
      ancestors(dep, seen);
    }
  }
  return seen;
}

describe('tanduna/quests.json', () => {
  it('has unique quest ids and titles', () => {
    const ids = file.quests.map((q) => q.id);
    const titles = file.quests.map((q) => q.title);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it('plans waves of one to two weeks, in order, inside the quarter', () => {
    let previousEnd = '';
    for (const w of file.waves) {
      const days = (Date.parse(w.end) - Date.parse(w.start)) / DAY_MS + 1;
      expect(days, w.id).toBeGreaterThanOrEqual(7);
      expect(days, w.id).toBeLessThanOrEqual(14);
      expect(w.start > previousEnd, `${w.id} overlaps the previous wave`).toBe(true);
      expect(w.start >= file.quarter.start && w.end <= file.quarter.end, w.id).toBe(true);
      previousEnd = w.end;
    }
  });

  it('puts every quest in a known wave and every wave holds quests', () => {
    for (const q of file.quests) expect(waveIndex.has(q.wave), q.id).toBe(true);
    for (const w of file.waves) {
      expect(file.quests.some((q) => q.wave === w.id), `${w.id} is empty`).toBe(true);
    }
  });

  it('gives quests after the first wave concrete work instructions', () => {
    for (const q of file.quests) {
      if (q.wave !== file.waves[0]!.id) expect(q.instructions, q.id).toBeDefined();
    }
  });

  it('depends only on existing quests from the same or an earlier wave, without cycles', () => {
    for (const q of file.quests) {
      for (const dep of q.dependsOn) {
        const target = byId.get(dep);
        expect(target, `${q.id} depends on unknown ${dep}`).toBeDefined();
        expect(waveIndex.get(target!.wave)! <= waveIndex.get(q.wave)!, `${q.id} -> ${dep}`).toBe(true);
      }
      expect(ancestors(q.id).has(q.id), `${q.id} is in a dependency cycle`).toBe(false);
    }
  });

  it('keeps every quest inside contributor-safe scope paths', () => {
    for (const q of file.quests) {
      for (const p of q.scopePaths) {
        expect(p.includes('..'), `${q.id}: ${p}`).toBe(false);
        expect(isAllowedScopePath(p), `${q.id}: ${p} is outside allowed quest scope`).toBe(true);
      }
    }
  });

  it('matches single-file scope entries exactly, not as prefixes', () => {
    expect(isAllowedScopePath('docs/quickstart.md')).toBe(true);
    expect(isAllowedScopePath('docs/quickstart.md.bak')).toBe(false);
    expect(isAllowedScopePath('docs/quickstart.mdx')).toBe(false);
    expect(isAllowedScopePath('packages/mcp-server/package.json.orig')).toBe(false);
    expect(isAllowedScopePath('docs/other.md')).toBe(false);
  });

  it('uses only canonical relative scope paths', () => {
    for (const q of file.quests) {
      for (const p of q.scopePaths) expect(isCanonicalPath(p), `${q.id}: ${p}`).toBe(true);
    }
  });

  it('lets only the creating quest touch each protected privacy canary suite', () => {
    for (const q of file.quests) {
      for (const p of q.scopePaths) expect(canaryViolation(q.id, p), q.id).toBeNull();
    }
  });

  it('rejects canary claims through path aliases or by a dependent quest', () => {
    expect(canaryViolation('BC-Q83', 'packages/core/test/./canaries/corpus.ts')).not.toBeNull();
    expect(canaryViolation('BC-Q83', 'packages/core/test/canaries//corpus.ts')).not.toBeNull();
    expect(canaryViolation('BC-Q83', 'packages/core/test/x/../canaries/corpus.ts')).not.toBeNull();
    expect(canaryViolation('BC-Q83', 'packages\\core\\test\\canaries\\corpus.ts')).not.toBeNull();
    expect(canaryViolation('BC-Q83', 'packages/core/test/canaries/corpus.ts')).not.toBeNull();
    expect(canaryViolation('BC-Q83', 'packages/core/test/canaries/new-suite.test.ts')).not.toBeNull();
    expect(canaryViolation('BC-Q17', 'packages/core/test/canaries/corpus.ts')).toBeNull();
    expect(canaryViolation('BC-Q83', 'packages/core/test/canaries/injection-canaries.test.ts')).toBeNull();
  });

  it('lets two quests share a path only when one must merge before the other', () => {
    const owners = new Map<string, string[]>();
    for (const q of file.quests) {
      for (const p of q.scopePaths) owners.set(p, [...(owners.get(p) ?? []), q.id]);
    }
    for (const [p, ids] of owners) {
      for (let i = 0; i < ids.length; i++) {
        for (let j = i + 1; j < ids.length; j++) {
          const [a, b] = [ids[i]!, ids[j]!];
          expect(
            ancestors(a).has(b) || ancestors(b).has(a),
            `${p} is shared by ${a} and ${b}, which could run in parallel`
          ).toBe(true);
        }
      }
    }
  });

  it('points each test command only at test files inside the quest scope', () => {
    for (const q of file.quests) {
      const targets = q.testCommand.slice('npx vitest run '.length).trim().split(/\s+/);
      expect(targets.length, q.id).toBeGreaterThan(0);
      expect(new Set(targets).size, `${q.id} repeats a test file`).toBe(targets.length);
      for (const target of targets) {
        expect(q.scopePaths, q.id).toContain(target);
        expect(target.endsWith('.test.ts'), `${q.id}: ${target}`).toBe(true);
      }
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

it('gives each unclaimed brief a starting check and a scope boundary', () => {
  for (const quest of file.quests.filter(q => q.id !== 'BC-Q11')) {
    expect(quest.instructions?.[0], quest.id).toMatch(/^Start by /);
    expect(quest.instructions?.some(step => step.startsWith('Exclude ')), quest.id).toBe(true);
  }
});

it('assigns the first quarter demos to M1, including the five-minute guide', () => {
  for (const quest of file.quests) expect(quest.roadmapMilestone, quest.id).toBe('M1');
});

it('keeps coordination notes separate from the published prerequisites', () => {
  expect(byId.get('BC-Q54')?.dependsOn).toEqual(['BC-Q42']);
  expect(byId.get('BC-Q84')?.dependsOn).toEqual(['BC-Q76', 'BC-Q79', 'BC-Q80', 'BC-Q82']);
  expect(byId.get('BC-Q78')?.dependsOn).toEqual(['BC-Q11']);
});

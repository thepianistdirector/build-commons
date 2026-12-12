import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (rel: string): unknown => JSON.parse(readFileSync(path.join(repoRoot, rel), 'utf8'));

const HorizonSchema = z
  .object({
    label: z.string().min(1),
    summary: z.string().min(1).max(800),
    goals: z.array(z.string().min(1).max(240)).min(1).max(8)
  })
  .strict();

const QuarterSchema = z
  .object({
    label: z.string().min(1),
    status: z.enum(['now', 'next', 'later']),
    theme: z.string().min(1).max(120),
    summary: z.string().min(1).max(800),
    goals: z.array(z.string().min(1).max(240)).min(1).max(8)
  })
  .strict();

const RoadmapSchema = z
  .object({
    vision: z.string().min(1).max(1200),
    horizons: z.array(HorizonSchema).length(3),
    quarters: z.array(QuarterSchema).length(4)
  })
  .strict();

const TASK_ID = /^tsk_[0-9a-f]{32}$/;

const QuarterPlanSchema = z
  .object({
    schemaVersion: z.literal(1),
    project: z.literal('build-commons'),
    quarter: z.unknown(),
    note: z.string(),
    publications: z.record(z.string().regex(/^tpub_[0-9a-f]{32}$/)),
    waves: z.array(
      z
        .object({
          id: z.string().regex(/^W\d+$/),
          name: z.string().min(5).max(80),
          start: z.string(),
          end: z.string(),
          outcome: z.string(),
          quests: z.array(z.object({ questId: z.string().regex(/^BC-Q\d{2}$/), taskId: z.string().regex(TASK_ID) }).strict())
        })
        .strict()
    )
  })
  .strict();

describe('tanduna/roadmap.json', () => {
  it('matches the Tanduna roadmap shape and length limits', () => {
    const roadmap = RoadmapSchema.parse(readJson('tanduna/roadmap.json'));
    expect(roadmap.horizons.map((h) => h.label)).toEqual(['5 years', '3 years', '12 months']);
    expect(roadmap.quarters.map((q) => q.status)).toEqual(['now', 'next', 'later', 'later']);
  });
});

describe('tanduna/quarter-plan.json', () => {
  const plan = QuarterPlanSchema.parse(readJson('tanduna/quarter-plan.json'));
  const quests = readJson('tanduna/quests.json') as {
    waves: { id: string; start: string; end: string }[];
    quests: { id: string; wave: string; dependsOn: string[] }[];
  };

  it('has the same waves, dates and quest membership as quests.json', () => {
    expect(plan.waves.map((w) => [w.id, w.start, w.end])).toEqual(quests.waves.map((w) => [w.id, w.start, w.end]));
    for (const wave of plan.waves) {
      const expected = quests.quests.filter((q) => q.wave === wave.id).map((q) => q.id).sort();
      expect(wave.quests.map((q) => q.questId).sort()).toEqual(expected);
    }
  });

  it('lists every quest and Tanduna task exactly once', () => {
    const all = plan.waves.flatMap((w) => w.quests);
    expect(new Set(all.map((q) => q.questId)).size).toBe(quests.quests.length);
    expect(new Set(all.map((q) => q.taskId)).size).toBe(all.length);
  });

  it('orders each quest after every dependency', () => {
    const position = new Map(plan.waves.flatMap((w) => w.quests).map((q, i) => [q.questId, i]));
    for (const quest of quests.quests) {
      for (const dep of quest.dependsOn) {
        expect(position.get(dep), `${quest.id} depends on ${dep}`).toBeLessThan(position.get(quest.id)!);
      }
    }
  });
});

describe('docs/assets/tanduna/images.json', () => {
  const ImageSchema = z
    .object({
      file: z.string().regex(/^[a-z0-9-]+\.(png|jpe?g|webp)$/),
      altText: z.string().min(20),
      caption: z.string().optional(),
      cover: z.boolean().optional()
    })
    .strict();
  const images = z.array(ImageSchema).min(1).max(6).parse(readJson('docs/assets/tanduna/images.json'));

  it('has exactly one cover, listed first', () => {
    expect(images[0]?.cover).toBe(true);
    expect(images.filter((i) => i.cover).length).toBe(1);
  });

  it('points at files under the Tanduna size limits', () => {
    let total = 0;
    for (const image of images) {
      const file = path.join(repoRoot, 'docs/assets/tanduna', image.file);
      expect(existsSync(file), image.file).toBe(true);
      const size = statSync(file).size;
      expect(size, image.file).toBeLessThanOrEqual(3 * 1024 * 1024);
      total += size;
    }
    expect(total).toBeLessThanOrEqual(8 * 1024 * 1024);
  });
});

describe('reader-facing plan', () => {
  const roadmap = RoadmapSchema.parse(readJson('tanduna/roadmap.json'));
  const plan = QuarterPlanSchema.parse(readJson('tanduna/quarter-plan.json'));
  const page = readFileSync(path.join(repoRoot, 'ROADMAP.md'), 'utf8');

  function matchesWaveSections(markdown: string) {
    const sections = markdown.split(/(?=^#{2,3} )/m).filter(section => section.startsWith('### Wave '));
    return sections.length === plan.waves.length && plan.waves.every((wave, i) => {
      const section = sections[i]!;
      const ids = wave.quests.map(q => q.questId);
      const [heading, dates, outcome] = section.trim().split(/\n\n+/);
      return heading === '### ' + wave.name &&
        dates === `${wave.start} to ${wave.end} · ${ids.join(', ')}` &&
        outcome === wave.outcome &&
        (section.match(/BC-Q\d+/g) ?? []).join(', ') === ids.join(', ');
    });
  }

  it('rejects swapped, duplicated or missing quest IDs in a wave', () => {
    const swapped = page.replace(/BC-Q62|BC-Q73/g, id => id === 'BC-Q62' ? 'BC-Q73' : 'BC-Q62');
    expect(matchesWaveSections(swapped)).toBe(false);
    expect(matchesWaveSections(page.replace('BC-Q62, BC-Q63', 'BC-Q62, BC-Q62, BC-Q63'))).toBe(false);
    expect(matchesWaveSections(page.replace('BC-Q62, BC-Q63', 'BC-Q63'))).toBe(false);
  });

  it('shows the same demo, membership, dates and outcomes in both plans and the guide', () => {
    const { waves } = readJson('tanduna/quests.json') as { waves: Array<{ name: string; outcome: string }> };
    expect(matchesWaveSections(page)).toBe(true);
    plan.waves.forEach((wave, i) => {
      expect(wave.name.endsWith(waves[i]!.name)).toBe(true);
      expect(wave.outcome).toEqual(waves[i]!.outcome);
      for (const part of [wave.name, wave.start, wave.end, wave.outcome, ...wave.quests.map(q => q.questId)]) {
        expect(page.includes(part), part).toBe(true);
      }
    });
  });

  it('keeps the vision, time horizons and observable targets in sync', () => {
    expect(page.includes(roadmap.vision)).toBe(true);
    for (const period of [...roadmap.quarters, ...roadmap.horizons]) {
      for (const text of [period.label, period.summary, ...period.goals]) {
        expect(page.includes(text), text).toBe(true);
      }
    }
  });
});

describe('cross-language evidence', () => {
  const roadmap = RoadmapSchema.parse(readJson('tanduna/roadmap.json'));
  const guide = readFileSync(path.join(repoRoot, 'docs/reuse.md'), 'utf8');

  it('retains the long-term goal and a falsifiable two-mirror drill', () => {
    expect(roadmap.vision).toContain('2036');
    expect(roadmap.quarters[3]?.summary).toContain('two independent mirrors');
    expect(roadmap.quarters[3]?.goals.some(g => g.includes('404'))).toBe(true);
    for (const operation of ['recipe.match', 'example.replay', 'adaptation.diff', 'counterexample.trace']) {
      expect(guide.includes(operation), operation).toBe(true);
    }
  });

  it('keeps quarterly commitments and demo instructions connected to the six waves', () => {
    const { quests } = readJson('tanduna/quests.json') as {
      quests: { id: string; wave: string; instructions?: string[] }[];
    };
    const examples = quests.filter(q => q.instructions?.some(step => step.startsWith('Demo check')));
    expect(new Set(examples.map(q => q.wave)).size).toBe(6);
    expect(examples.map(q => q.id)).not.toContain('BC-Q11');
    expect(quests.find(q => q.id === 'BC-Q84')?.instructions?.join(' ')).toContain('in-process');
  });
});

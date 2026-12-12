import { describe, expect, it } from 'vitest';
import { CreateRecipeInputSchema, PublicRecipeSchema, SearchQuerySchema } from '@build-commons/core';
import { generateDeletionToken, hashDeletionToken, type RecipeStore } from '../src/index.js';

export function fixture(intent = 'Paginate rows with a stable cursor') {
  const token = generateDeletionToken();
  const input = CreateRecipeInputSchema.parse({
    intent,
    stack: ['TypeScript', 'postgres'],
    templateFiles: [{ path: 'rule.txt', content: 'Order by time and unique ID.' }],
    deletionTokenHash: hashDeletionToken(token)
  });
  return { token, input };
}

const query = SearchQuerySchema.parse({ intentQuery: 'stable cursor', stackTags: ['postgres'] });

export async function checkQuarantine(store: RecipeStore) {
  const { id } = await store.create(fixture().input);
  expect(await store.quarantine(id)).toBe(true);
  expect(await store.getActiveById(id), 'quarantined lookup').toBeNull();
  expect(await store.searchActive(query), 'quarantined search').toEqual([]);
}

/** Supply a fresh empty store for each case, including async adapters. */
export function describeRecipeStoreContract(name: string, makeStore: () => RecipeStore | Promise<RecipeStore>) {
  describe(name, () => {
    it('creates an active public record with a UUIDv7 identifier', async () => {
      const store = await makeStore();
      const saved = PublicRecipeSchema.parse(await store.create(fixture().input));
      expect(saved.status).toBe('active');
      expect(await store.getActiveById(saved.id)).toEqual(saved);
    });

    it('returns an active match and explains the score', async () => {
      const store = await makeStore();
      const saved = await store.create(fixture().input);
      const matches = await store.searchActive(query);
      expect(matches).toHaveLength(1);
      expect(matches[0]!.recipe).toEqual(saved);
      expect(matches[0]!.reasons.length).toBeGreaterThan(0);
      expect(matches[0]!.score).toBeGreaterThan(0);
    });

    it('never exposes the deletion digest on any read', async () => {
      const store = await makeStore();
      const { input } = fixture();
      const saved = await store.create(input);
      const results = [saved, await store.getActiveById(saved.id), await store.searchActive(query)];
      expect(JSON.stringify(results)).not.toContain(input.deletionTokenHash);
      expect(JSON.stringify(results)).not.toContain('deletionTokenHash');
    });

    it('hides quarantined recipes on both paths', async () => checkQuarantine(await makeStore()));

    it('preserves the row after an incorrect key', async () => checkWrongKey(await makeStore()));

    it('removes the live record immediately and cannot delete twice', async () => {
      const store = await makeStore();
      const { input, token } = fixture();
      const { id } = await store.create(input);
      expect(await store.deleteByToken(id, token)).toBe(true);
      expect(await store.getActiveById(id)).toBeNull();
      expect(await store.searchActive(query)).toEqual([]);
      expect(await store.deleteByToken(id, token)).toBe(false);
    });

    it('limits the search result count', async () => checkRanking(await makeStore()));

    it('allows a quarantined row to be deleted by its owner', async () => {
      const store = await makeStore();
      const { input, token } = fixture();
      const { id } = await store.create(input);
      await store.quarantine(id);
      expect(await store.deleteByToken(id, token)).toBe(true);
    });
  });
}

export async function checkWrongKey(store: RecipeStore) {
  const { input, token } = fixture();
  const saved = await store.create(input);
  expect(await store.deleteByToken(saved.id, generateDeletionToken())).toBe(false);
  expect(await store.getActiveById(saved.id)).toEqual(saved);
  expect((await store.searchActive(query)).map(m => m.recipe), 'wrong-key search').toEqual([saved]);
  expect(await store.deleteByToken(saved.id, token)).toBe(true);
  expect(await store.getActiveById(saved.id)).toBeNull();
  expect(await store.searchActive(query)).toEqual([]);
}

export async function checkRanking(store: RecipeStore) {
  const weak = await store.create(fixture('Read a cursor for events').input);
  const strong = await store.create(fixture().input);
  const matches = await store.searchActive(query);
  expect(matches).toHaveLength(2);
  expect(matches[0]!.score, 'descending scores').toBeGreaterThan(matches[1]!.score);
  expect(matches.map(m => m.recipe.id)).toEqual([strong.id, weak.id]);
  expect(await store.searchActive({ ...query, limit: 1 })).toEqual(matches.slice(0, 1));
}

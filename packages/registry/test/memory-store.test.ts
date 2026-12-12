import { expect, it } from 'vitest';
import { SearchQuerySchema } from '@build-commons/core';
import { createMemoryRecipeStore } from '../src/memory-store.js';
import { fixture } from './store-contract.js';

const query = SearchQuerySchema.parse({ intentQuery: 'STABLE cursor', stackTags: ['postgres'] });

it('rejects a synthetic identity field before storing and recovers with a clean draft', async () => {
  const store = createMemoryRecipeStore();
  const { input } = fixture();
  const unsafe = { ...input, authorEmail: 'sample@example.org' };
  await expect(store.create(unsafe)).rejects.toThrow();
  expect(await store.searchActive(query)).toEqual([]);
  const saved = await store.create(input);
  expect((await store.searchActive(query))[0]?.recipe).toEqual(saved);
});

it('isolates stored records from mutations of the source and all returned objects', async () => {
  const store = createMemoryRecipeStore();
  const { input } = fixture();
  const saved = await store.create(input);
  const original = structuredClone(saved);
  input.templateFiles[0]!.content = 'changed input';
  saved.stack.length = 0;
  (await store.getActiveById(saved.id))!.templateFiles.length = 0;
  (await store.searchActive(query))[0]!.recipe.constraints.push('changed');
  expect(await store.getActiveById(saved.id)).toEqual(original);
});

it('ranks eligible matches, explains results without quoting text and limits after scoring', async () => {
  const store = createMemoryRecipeStore();
  const weak = await store.create(fixture('Paginate on a different key').input);
  const strong = await store.create(fixture().input);
  const matches = await store.searchActive(query);
  expect(matches.map(m => m.recipe.id)).toEqual([strong.id, weak.id]);
  expect(matches[0]!.score).toBeGreaterThan(matches[1]!.score);
  expect(matches.every(m => m.reasons.length && !/stable|cursor/i.test(m.reasons.join()))).toBe(true);
  expect(await store.searchActive({ ...query, limit: 1 })).toEqual(matches.slice(0, 1));
  expect(await store.searchActive({ ...query, constraints: ['no-orm'] })).toEqual([]);
});

it('refuses malformed searches and never promotes a missing row', async () => {
  const store = createMemoryRecipeStore();
  await expect(store.searchActive({ ...query, limit: 0 })).rejects.toThrow();
  expect(await store.quarantine('missing')).toBe(false);
  expect(await store.getActiveById('missing')).toBeNull();
});

it('keeps both reads intact if quarantine cannot construct its timestamp', async () => {
  let time = 1000;
  const store = createMemoryRecipeStore({ now: () => time });
  const row = await store.create(fixture().input);
  time = NaN;
  await expect(store.quarantine(row.id)).rejects.toThrow();
  expect(await store.getActiveById(row.id)).toEqual(row);
  expect((await store.searchActive(query))[0]?.recipe).toEqual(row);
});

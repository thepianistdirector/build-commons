import { expect, it } from 'vitest';
import { createMemoryRecipeStore } from '../src/memory-store.js';
import { checkQuarantine, checkWrongKey, checkRanking, describeRecipeStoreContract } from './store-contract.js';

describeRecipeStoreContract('memory', createMemoryRecipeStore);

it('catches a backend that reports quarantine without hiding the row', async () => {
  const broken = { ...createMemoryRecipeStore(), quarantine: async () => true };
  await expect(checkQuarantine(broken)).rejects.toThrow('quarantined lookup');
});

it('detects a lost search entry after a wrong key', async () => {
  const store = createMemoryRecipeStore();
  let hidden = false;
  await expect(checkWrongKey({
    ...store,
    async deleteByToken() { hidden = true; return false; },
    searchActive: query => hidden ? Promise.resolve([]) : store.searchActive(query)
  })).rejects.toThrow('wrong-key search');
});

it('detects a backend returning lower scores first', async () => {
  const store = createMemoryRecipeStore();
  await expect(checkRanking({
    ...store,
    searchActive: async query => (await store.searchActive(query)).reverse()
  })).rejects.toThrow('descending scores');
});

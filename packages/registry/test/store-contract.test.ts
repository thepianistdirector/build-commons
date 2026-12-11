import { expect, it } from 'vitest';
import { createMemoryRecipeStore } from '../src/memory-store.js';
import { checkQuarantine, describeRecipeStoreContract } from './store-contract.js';

describeRecipeStoreContract('memory', createMemoryRecipeStore);

it('catches a backend that reports quarantine without hiding the row', async () => {
  const broken = { ...createMemoryRecipeStore(), quarantine: async () => true };
  await expect(checkQuarantine(broken)).rejects.toThrow('quarantined lookup');
});

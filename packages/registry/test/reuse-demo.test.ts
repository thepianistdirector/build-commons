import { expect, it, vi } from 'vitest';
import { createMemoryRecipeStore } from '../src/memory-store.js';
import { runDemo } from '../src/reuse-demo.js';

function session(consent = true) {
  const store = createMemoryRecipeStore();
  const create = vi.spyOn(store, 'create');
  const remove = vi.spyOn(store, 'deleteByToken');
  const output: string[] = [];
  let elapsed = 0;
  const io = {
    write: (line: string) => output.push(line),
    now: () => elapsed,
    ask: async (prompt: string) => {
      if (prompt.startsWith('First')) {
        elapsed += 6_000;
        return 'CAB';
      }
      if (prompt.startsWith('Second')) {
        elapsed += 8_000;
        return 'DFE';
      }
      expect(create).not.toHaveBeenCalled();
      expect(output.join('\n')).toContain('Rejected');
      expect(output.join('\n')).toContain('rule.txt');
      return consent ? prompt.match(/[a-f0-9]{8}/)![0] : '';
    }
  };
  return { io, store, create, remove, log: () => output.join('\n') };
}

it('rejects a synthetic identity locally and declines by default without a write', async () => {
  const { store, io, create, log } = session(false);
  await runDemo(io, store);
  expect(create).not.toHaveBeenCalled();
  expect(log()).toContain('Nothing shared');
  expect(log()).not.toContain('example.org');
});

it('shares only the reviewed fields, inspects a frame and proves deletion', async () => {
  const { store, io, create, log, remove } = session();
  await runDemo(io, store);
  expect(create).toHaveBeenCalledTimes(1);
  const { deletionTokenHash, ...shown } = create.mock.calls[0]![0];
  expect(log()).toContain(JSON.stringify(shown, null, 2));
  expect(log()).not.toContain(deletionTokenHash);
  expect(log()).not.toContain('example.org');
  expect(log()).toMatch(/<<<UNTRUSTED_RECIPE_DATA:([0-9a-f]{32})>>>[\s\S]+<<<END_UNTRUSTED_RECIPE_DATA:\1>>>/);
  expect(log()).toContain('Seconds saved: -2.00');
  expect(log()).toContain('Local check · DE misses F · DFE matches all 3 rows');
  expect(log()).toContain('0 matches');
  expect(remove).toHaveBeenCalledTimes(1);
  const [id, key] = remove.mock.calls[0]!;
  expect(log()).not.toContain(key);
  expect(await store.getActiveById(id)).toBeNull();
});

it('counts a missing row as failure and never treats it as a faster solution', async () => {
  const { store, io, log } = session();
  const ask = io.ask;
  io.ask = async prompt => prompt.startsWith('Second') ? 'DF' : ask(prompt);
  await runDemo(io, store);
  expect(log()).toContain('Incomplete pair');
  expect(log()).not.toContain('Seconds saved');
});

it('withdraws the recipe even when the second developer disconnects', async () => {
  const { store, io, remove } = session();
  const ask = io.ask;
  io.ask = async prompt => {
    if (prompt.startsWith('Second')) throw new Error('Disconnected');
    return ask(prompt);
  };
  await expect(runDemo(io, store)).rejects.toThrow('Disconnected');
  expect(remove).toHaveBeenCalledOnce();
});

it('preserves both the session error and a withdrawal failure', async () => {
  const { store, io, remove } = session();
  const ask = io.ask;
  io.ask = async prompt => {
    if (prompt.startsWith('Second')) throw new Error('Disconnected');
    return ask(prompt);
  };
  remove.mockResolvedValueOnce(false);
  await expect(runDemo(io, store)).rejects.toMatchObject({
    errors: [new Error('Disconnected'), new Error('Withdrawal check failed')]
  });
});

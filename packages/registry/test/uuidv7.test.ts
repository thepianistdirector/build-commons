import { expect, it } from 'vitest';
import { RecipeSchema } from '@build-commons/core';
import { uuidv7 } from '../src/uuidv7.js';

it('keeps 1,000 identifiers ordered with a fixed clock, including a carry', () => {
  const ms = 1_700_000_000_000;
  const random = (length: number) => Buffer.alloc(length, 255);
  let previous = '';
  for (let i = 0; i < 1_000; i++) {
    const id = uuidv7(() => ms, random);
    expect(RecipeSchema.shape.id.parse(id)).toBe(id);
    expect(parseInt(id.replaceAll('-', '').slice(0, 12), 16)).toBe(ms);
    expect(id > previous).toBe(true);
    previous = id;
  }
});

it('refuses invalid clocks and insufficient random bytes', () => {
  for (const ms of [-1, 0.1, 2 ** 48, NaN]) expect(() => uuidv7(() => ms)).toThrow();
  expect(() => uuidv7(() => 123, () => Buffer.alloc(0))).toThrow();
});

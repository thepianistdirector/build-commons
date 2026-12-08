import { describe, expect, it } from 'vitest';
import type { Detector } from '@build-commons/core';
import { expectDetectorContract, spanOf } from './helpers.js';

const text = 'token=CANARYVALUE end';

function fixed(spans: Array<[number, number]>): Detector {
  return {
    id: 'fake',
    category: 'secretsRedacted',
    detect: () => spans.map(([start, end]) => ({ category: 'secretsRedacted' as const, start, end }))
  };
}

describe('expectDetectorContract', () => {
  const samples = { positive: [{ text, spans: [spanOf(text, 'CANARYVALUE')] }], negative: [] };

  it('passes a detector that returns the exact expected span', () => {
    expect(() => expectDetectorContract(fixed([spanOf(text, 'CANARYVALUE')]), samples)).not.toThrow();
  });

  it('fails a detector that flags the wrong slice and leaves the secret in place', () => {
    expect(() => expectDetectorContract(fixed([[0, 1]]), samples)).toThrow();
  });

  it('fails fractional offsets', () => {
    expect(() => expectDetectorContract(fixed([[6.5, 17]]), samples)).toThrow();
  });
});

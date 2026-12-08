import { expect } from 'vitest';
import type { Detector } from '@build-commons/core';

/** Shared contract every detector quest must pass. */
export function expectDetectorContract(detector: Detector, samples: { positive: string[]; negative: string[] }) {
  expect(detector.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  for (const text of samples.positive) {
    const findings = detector.detect(text);
    expect(findings.length, `expected a finding in: ${JSON.stringify(text)}`).toBeGreaterThan(0);
    let lastEnd = 0;
    for (const f of findings) {
      expect(f.category).toBe(detector.category);
      expect(f.start).toBeGreaterThanOrEqual(lastEnd);
      expect(f.end).toBeGreaterThan(f.start);
      expect(f.end).toBeLessThanOrEqual(text.length);
      expect(Object.keys(f).sort()).toEqual(['category', 'end', 'start']);
      lastEnd = f.end;
    }
    expect(detector.detect(text)).toEqual(findings);
  }
  for (const text of samples.negative) {
    expect(detector.detect(text), `unexpected finding in: ${JSON.stringify(text)}`).toEqual([]);
  }
}

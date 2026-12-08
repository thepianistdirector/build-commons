import { expect } from 'vitest';
import type { Detector, DetectorFinding } from '@build-commons/core';

/** A positive sample with the exact spans the detector must return, as [start, end) pairs. */
export interface PositiveSample {
  text: string;
  spans: Array<[start: number, end: number]>;
}

/**
 * Shared contract every detector quest must pass. Positive samples state exact expected
 * spans, so a detector that flags the wrong slice (and leaves the secret in place) fails.
 */
export function expectDetectorContract(
  detector: Detector,
  samples: { positive: PositiveSample[]; negative: string[] }
) {
  expect(detector.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  expect(samples.positive.length).toBeGreaterThan(0);
  for (const { text, spans } of samples.positive) {
    expect(spans.length, `sample must declare spans: ${JSON.stringify(text)}`).toBeGreaterThan(0);
    const findings = detector.detect(text);
    let lastEnd = 0;
    for (const f of findings) {
      expect(Object.keys(f).sort()).toEqual(['category', 'end', 'start']);
      expect(Number.isInteger(f.start) && Number.isInteger(f.end)).toBe(true);
      expect(f.start).toBeGreaterThanOrEqual(lastEnd);
      expect(f.end).toBeGreaterThan(f.start);
      expect(f.end).toBeLessThanOrEqual(text.length);
      lastEnd = f.end;
    }
    const expected: DetectorFinding[] = spans.map(([start, end]) => ({
      category: detector.category,
      start,
      end
    }));
    expect(findings, `wrong spans in: ${JSON.stringify(text)}`).toEqual(expected);
    expect(detector.detect(text)).toEqual(findings);
  }
  for (const text of samples.negative) {
    expect(detector.detect(text), `unexpected finding in: ${JSON.stringify(text)}`).toEqual([]);
  }
}

/** Convenience: span of the first occurrence of `needle` in `text`. */
export function spanOf(text: string, needle: string): [number, number] {
  const start = text.indexOf(needle);
  if (start < 0) throw new Error(`needle not found: ${needle}`);
  return [start, start + needle.length];
}

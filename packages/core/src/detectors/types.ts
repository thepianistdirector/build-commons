import type { RedactionCategory } from '../schema.js';

/**
 * One span of text a detector flags. Offsets are UTF-16 code-unit indices into the
 * scanned string (JavaScript string indices), with `start` inclusive and `end` exclusive.
 * A finding never carries the matched text itself, so findings are safe to log or count.
 */
export interface DetectorFinding {
  category: RedactionCategory;
  start: number;
  end: number;
}

/**
 * A v0.1 privacy detector (AGENTS.md invariant 2). Detectors are pure, synchronous and
 * deterministic: no I/O, no network, no randomness. They run locally before publish and
 * search, and again on the registry at ingest. Findings are sorted by `start` and do not
 * overlap.
 */
export interface Detector {
  /** Stable kebab-case id, e.g. "email". */
  readonly id: string;
  readonly category: RedactionCategory;
  detect(text: string): DetectorFinding[];
}

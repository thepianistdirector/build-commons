import { describe, expect, it } from 'vitest';
import {
  generateDeletionToken,
  hashDeletionToken,
  verifyDeletionTokenHash
} from '@build-commons/registry';

describe('deletion capability tokens', () => {
  it('generates 256-bit hex tokens and hashes them deterministically with SHA-256', () => {
    const token = generateDeletionToken();
    expect(token).toMatch(/^[0-9a-f]{64}$/);
    const digest = hashDeletionToken(token);
    expect(digest).toMatch(/^[0-9a-f]{64}$/);
    expect(digest).not.toBe(token);
    expect(hashDeletionToken(token)).toBe(digest);
  });

  it('verifies matching tokens in constant time and rejects mismatches or malformed hashes', () => {
    const token = generateDeletionToken();
    const other = generateDeletionToken();
    const digest = hashDeletionToken(token);

    expect(verifyDeletionTokenHash(token, digest)).toBe(true);
    expect(verifyDeletionTokenHash(other, digest)).toBe(false);
    expect(verifyDeletionTokenHash(token, 'short')).toBe(false);
    expect(verifyDeletionTokenHash('', digest)).toBe(false);
  });
});

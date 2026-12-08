import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { CreateRecipeInput, Recipe, SearchQuery } from '@build-commons/core';

const SHA256_HEX_RE = /^[0-9a-f]{64}$/;

export function generateDeletionToken(): string {
  return randomBytes(32).toString('hex');
}

export function hashDeletionToken(token: string): string {
  if (token.length === 0) {
    throw new Error('Deletion token must not be empty');
  }
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

export function verifyDeletionTokenHash(token: string, expectedHash: string): boolean {
  if (token.length === 0 || !SHA256_HEX_RE.test(expectedHash)) {
    return false;
  }
  const actual = Buffer.from(hashDeletionToken(token), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export interface SearchMatch {
  recipe: Recipe;
  score: number;
  reasons: string[];
}

export interface RecipeStore {
  create(input: CreateRecipeInput): Promise<Recipe>;
  getActiveById(id: string): Promise<Recipe | null>;
  searchActive(query: SearchQuery): Promise<SearchMatch[]>;
  deleteByToken(id: string, deletionToken: string): Promise<boolean>;
  quarantine(id: string): Promise<boolean>;
}

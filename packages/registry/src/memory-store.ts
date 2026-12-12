import {
  CreateRecipeInputSchema, PublicRecipeSchema, SearchQuerySchema,
  type PublicRecipe, type SearchQuery
} from '@build-commons/core';
import { verifyDeletionTokenHash, type RecipeStore, type SearchMatch } from './index.js';
import { uuidv7 } from './uuidv7.js';

interface Row {
  recipe: PublicRecipe;
  digest: string;
}

function words(text: string): Set<string> {
  return new Set(text.toLowerCase().match(/[\p{L}\p{N}]+/gu));
}

function rank(query: SearchQuery, candidates: PublicRecipe[]): SearchMatch[] {
  const terms = words(query.intentQuery);
  const matches: SearchMatch[] = [];
  for (const recipe of candidates) {
    if (!query.constraints.every(tag => recipe.constraints.includes(tag))) continue;
    const tags = query.stackTags.filter(tag => recipe.stack.includes(tag)).length;
    const hits = [...words(recipe.intent)].filter(word => terms.has(word)).length;
    if (!hits && !tags) continue;
    matches.push({
      recipe,
      score: hits + tags,
      reasons: [`intent words matched: ${hits}`, `stack tags matched: ${tags}`]
    });
  }
  return matches.sort((a, b) => b.score - a.score || a.recipe.id.localeCompare(b.recipe.id))
    .slice(0, query.limit);
}

/** Storage for already checked drafts. The caller owns privacy checks and consent.
 * Only detached public data crosses the read boundary.
 */
export function createMemoryRecipeStore(options: { now?: () => number } = {}): RecipeStore {
  const rows = new Map<string, Row>();
  const now = options.now ?? Date.now;

  return {
    async create(input) {
      const parsed = CreateRecipeInputSchema.safeParse(input);
      if (!parsed.success) throw new Error('Invalid recipe');
      const { deletionTokenHash, ...draft } = parsed.data;
      const ms = now();
      const id = uuidv7(() => ms);
      if (rows.has(id)) throw new Error('Duplicate recipe ID');
      const timestamp = new Date(ms).toISOString();
      const recipe = PublicRecipeSchema.parse({
        ...draft, id, status: 'active', createdAt: timestamp, updatedAt: timestamp
      });
      rows.set(id, { recipe, digest: deletionTokenHash });
      return structuredClone(recipe);
    },

    async getActiveById(id) {
      const recipe = rows.get(id)?.recipe;
      return recipe?.status === 'active' ? structuredClone(recipe) : null;
    },

    async searchActive(query) {
      const parsed = SearchQuerySchema.safeParse(query);
      if (!parsed.success) throw new Error('Invalid search');
      const active: PublicRecipe[] = [];
      for (const { recipe } of rows.values()) {
        if (recipe.status === 'active') active.push(recipe);
      }
      return structuredClone(rank(parsed.data, active));
    },

    async quarantine(id) {
      const row = rows.get(id);
      if (!row || row.recipe.status !== 'active') return false;
      const updatedAt = new Date(now()).toISOString();
      row.recipe = { ...row.recipe, status: 'quarantined', updatedAt };
      return true;
    },

    async deleteByToken(id, token) {
      const row = rows.get(id);
      if (!row || !verifyDeletionTokenHash(token, row.digest)) return false;
      return rows.delete(id);
    }
  };
}

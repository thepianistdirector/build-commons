import { describe, expect, it } from 'vitest';
import { MCP_TOOLS } from '@build-commons/mcp-server';

describe('MCP server tool contracts', () => {
  it('defines the four core v0.1 tools with explicit untrusted-data/opt-in rules', () => {
    const names = MCP_TOOLS.map((t) => t.name);
    expect(names).toEqual([
      'search_recipes',
      'get_recipe',
      'preview_anonymize',
      'submit_recipe'
    ]);

    const readTools = MCP_TOOLS.filter((t) => t.name === 'search_recipes' || t.name === 'get_recipe');
    for (const tool of readTools) {
      expect(tool.description.toLowerCase()).toContain('untrusted');
      expect(tool.description.toLowerCase()).toContain('zero authority');
    }
  });
});

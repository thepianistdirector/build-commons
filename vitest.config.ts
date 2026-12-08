import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@build-commons/core': path.join(rootDir, 'packages/core/src/index.ts'),
      '@build-commons/registry': path.join(rootDir, 'packages/registry/src/index.ts'),
      '@build-commons/cli': path.join(rootDir, 'packages/cli/src/index.ts'),
      '@build-commons/mcp-server': path.join(rootDir, 'packages/mcp-server/src/index.ts')
    }
  },
  test: {
    include: ['packages/*/test/**/*.test.ts', 'tanduna/**/*.test.ts', 'bench/**/*.test.ts'],
    environment: 'node'
  }
});

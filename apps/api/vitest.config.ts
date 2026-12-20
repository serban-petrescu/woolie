import { readFileSync } from 'node:fs';
import { type Plugin, defineConfig } from 'vitest/config';

// Mirrors esbuild's text loader, which bundles `import x from './a.md' with { type: 'text' }` for the Lambdas.
const markdownAsText: Plugin = {
  name: 'markdown-as-text',
  enforce: 'pre',
  load(id) {
    return id.endsWith('.md') ? `export default ${JSON.stringify(readFileSync(id, 'utf8'))};` : undefined;
  },
};

export default defineConfig({
  // Vitest assigns `process.env.*` defines to the environment of the main process, so the level reaches the
  // integration global setup as well as the test workers, before any module creates a logger.
  define: { 'process.env.POWERTOOLS_LOG_LEVEL': JSON.stringify('SILENT') },
  plugins: [markdownAsText],
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
          exclude: ['**/*.integration.test.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'integration',
          include: ['src/**/*.integration.test.ts'],
          globalSetup: ['src/app/common/test/postgres-container.global-setup.ts'],
          // One container per run; files share it, so they must isolate through their own rows.
          fileParallelism: false,
          testTimeout: 30_000,
          hookTimeout: 120_000,
        },
      },
    ],
  },
});

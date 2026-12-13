import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/app/common/entities/all-entities.ts',
  // drizzle-kit diffs against the snapshots here; the SQL it writes is converted into migration modules.
  out: './drizzle',
  schemaFilter: ['woolie'],
  breakpoints: true,
});

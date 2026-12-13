import { spawnSync } from 'node:child_process';
import { readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

import { fixStatementForDsql } from './utils/dsql-lint.util.ts';
import {
  DRIZZLE_OUT_DIR,
  MIGRATIONS_DIR,
  readSqlFile,
  renderMigrationModule,
  splitStatements,
  writeMigrationIndex,
} from './utils/migration-file.util.ts';

const DRIZZLE_KIT_BIN = join('node_modules', 'drizzle-kit', 'bin.cjs');

const { values } = parseArgs({ options: { name: { type: 'string' } } });
if (!values.name || !/^[a-z0-9-]+$/.test(values.name)) {
  console.error('usage: pnpm migration:generate --name <kebab-case-name>');
  process.exit(2);
}

const before = new Set(sqlFiles());
const kit = spawnSync(
  process.execPath,
  [DRIZZLE_KIT_BIN, 'generate', '--config', 'drizzle.config.ts', '--name', values.name.replaceAll('-', '_')],
  { stdio: 'inherit' },
);
if (kit.status !== 0) {
  process.exit(kit.status ?? 1);
}

const created = sqlFiles().filter((file) => !before.has(file));
if (created.length === 0) {
  console.log('No schema changes.');
  process.exit(0);
}

for (const file of created) {
  const sqlPath = join(DRIZZLE_OUT_DIR, file);
  const statements = splitStatements(readSqlFile(sqlPath)).map(fixStatementForDsql);
  const id = file.replace(/\.sql$/, '').replaceAll('_', '-');
  writeFileSync(join(MIGRATIONS_DIR, `${id}.migration.ts`), renderMigrationModule(id, statements));
  // The module is the source of truth; drizzle-kit only needs its snapshot in drizzle/meta.
  rmSync(sqlPath);
  console.log(`Wrote ${id}.migration.ts with ${String(statements.length)} statement(s).`);
}
writeMigrationIndex();
console.log('Review the generated statements, then run `pnpm fix` to format them.');

function sqlFiles(): string[] {
  return readdirSync(DRIZZLE_OUT_DIR).filter((file) => file.endsWith('.sql'));
}

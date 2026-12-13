import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const DRIZZLE_OUT_DIR = 'drizzle';
export const MIGRATIONS_DIR = join('src', 'app', 'common', 'migrations');
const STATEMENT_BREAKPOINT = '--> statement-breakpoint';
const MIGRATION_SUFFIX = '.migration.ts';

export function splitStatements(sqlText: string): string[] {
  return sqlText
    .split(STATEMENT_BREAKPOINT)
    .map((statement) => statement.trim().replace(/;$/, ''))
    .filter((statement) => statement.length > 0);
}

export function renderMigrationModule(id: string, statements: readonly string[]): string {
  const body = statements.map((statement) => `    ${JSON.stringify(statement)},`).join('\n');
  return [
    "import type { Migration } from '../models/migration.model.ts';",
    '',
    'export const migration: Migration = {',
    `  id: ${JSON.stringify(id)},`,
    '  statements: [',
    body,
    '  ],',
    '};',
    '',
  ].join('\n');
}

export function listMigrationModules(): string[] {
  return readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith(MIGRATION_SUFFIX))
    .sort();
}

export function migrationIdFromFile(file: string): string {
  return file.slice(0, -MIGRATION_SUFFIX.length);
}

export function writeMigrationIndex(): void {
  const files = listMigrationModules();
  const imports = files.map((file, index) => `import { migration as migration${String(index)} } from './${file}';`);
  const list = files.map((_, index) => `  migration${String(index)},`);
  const content = [
    "import type { Migration } from '../models/migration.model.ts';",
    ...imports,
    '',
    'export const ALL_MIGRATIONS: readonly Migration[] = [',
    ...list,
    '];',
    '',
  ].join('\n');
  writeFileSync(join(MIGRATIONS_DIR, 'all-migrations.ts'), content);
}

export function readSqlFile(path: string): string {
  return readFileSync(path, 'utf8');
}

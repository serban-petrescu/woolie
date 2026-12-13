import { ALL_MIGRATIONS } from '../src/app/common/migrations/all-migrations.ts';
import { lintStatementsForDsql } from './utils/dsql-lint.util.ts';

// Migrations run on Postgres in tests; this keeps Postgres-only SQL from ever reaching DSQL.
const failures = ALL_MIGRATIONS.map((migration) => ({ migration, lint: lintStatementsForDsql(migration.statements) }))
  .filter(({ lint }) => !lint.ok)
  .map(({ migration, lint }) => `${migration.id} is not DSQL-compatible:\n${lint.output}`);

if (failures.length > 0) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log(`${String(ALL_MIGRATIONS.length)} migration(s) are DSQL-compatible.`);

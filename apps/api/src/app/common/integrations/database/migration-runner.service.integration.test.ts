import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { ALL_MIGRATIONS } from '../../migrations/all-migrations.ts';
import { useTestDatabase } from '../../test/test-database.fixture.ts';
import { MigrationRunnerService } from './migration-runner.service.ts';
import { PostgresMigrationDialectService } from './postgres-migration-dialect.service.ts';

const db = useTestDatabase();
const runner = new MigrationRunnerService(db, new PostgresMigrationDialectService());

describe('MigrationRunnerService', () => {
  it('skips every statement the global setup already applied', async () => {
    const total = ALL_MIGRATIONS.reduce((sum, migration) => sum + migration.statements.length, 0);
    await expect(runner.run(ALL_MIGRATIONS)).resolves.toEqual({ appliedStatements: 0, skippedStatements: total });
  });

  it('resumes a migration at the first statement it has not applied', async () => {
    const table = `resume_${String(Date.now())}`;
    const migration = {
      id: `9999-test-${table}`,
      statements: [
        `CREATE TABLE "woolie"."${table}" ("id" text PRIMARY KEY)`,
        `CREATE INDEX ASYNC "${table}_idx" ON "woolie"."${table}"("id")`,
      ],
    };
    await runner.run([{ ...migration, statements: migration.statements.slice(0, 1) }]);
    await expect(runner.run([migration])).resolves.toEqual({ appliedStatements: 1, skippedStatements: 1 });

    const indexes = await db.execute(sql`SELECT 1 FROM pg_indexes WHERE indexname = ${`${table}_idx`}`);
    expect(indexes.rows).toHaveLength(1);
    await db.execute(sql.raw(`DROP TABLE "woolie"."${table}"`));
  });
});

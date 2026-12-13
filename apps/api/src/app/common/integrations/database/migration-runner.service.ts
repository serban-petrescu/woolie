import { sql } from 'drizzle-orm';

import { MIGRATIONS_SCHEMA, MIGRATIONS_TABLE } from '../../constants/database.constant.ts';
import type { Database } from '../../models/database.model.ts';
import type { Migration, MigrationDialect, MigrationResult } from '../../models/migration.model.ts';
import { getAppLogger } from '../../utils/logger.util.ts';
import { withOccRetry } from '../../utils/occ-retry.util.ts';

const logger = getAppLogger('migration-runner');
const trackingTable = sql`${sql.identifier(MIGRATIONS_SCHEMA)}.${sql.identifier(MIGRATIONS_TABLE)}`;

// Tracks each statement, not each migration: DSQL commits DDL one statement at a time,
// so a migration interrupted halfway must resume at the next statement, not replay the first.
export class MigrationRunnerService {
  private readonly db: Database;
  private readonly dialect: MigrationDialect;

  constructor(db: Database, dialect: MigrationDialect) {
    this.db = db;
    this.dialect = dialect;
  }

  async run(migrations: readonly Migration[]): Promise<MigrationResult> {
    await this.ensureTrackingTable();
    const applied = await this.appliedKeys();
    const result: MigrationResult = { appliedStatements: 0, skippedStatements: 0 };

    for (const migration of [...migrations].sort((a, b) => a.id.localeCompare(b.id))) {
      for (const [index, statement] of migration.statements.entries()) {
        if (applied.has(trackingKey(migration.id, index))) {
          result.skippedStatements++;
          continue;
        }
        await this.apply(migration.id, index, statement);
        result.appliedStatements++;
      }
    }
    logger.info('migrations complete', { ...result });
    return result;
  }

  private async apply(migrationId: string, index: number, statement: string): Promise<void> {
    logger.info('applying statement', { migrationId, index });
    const prepared = this.dialect.prepare(statement);
    const executed = await withOccRetry(() => this.db.execute(sql.raw(prepared)));
    await this.dialect.awaitCompletion(prepared, executed.rows);
    await withOccRetry(() =>
      this.db.execute(
        sql`INSERT INTO ${trackingTable} (migration_id, statement_index) VALUES (${migrationId}, ${index})`,
      ),
    );
  }

  private async ensureTrackingTable(): Promise<void> {
    await this.db.execute(sql`CREATE SCHEMA IF NOT EXISTS ${sql.identifier(MIGRATIONS_SCHEMA)}`);
    await this.db.execute(
      sql`CREATE TABLE IF NOT EXISTS ${trackingTable} (
        migration_id text NOT NULL,
        statement_index integer NOT NULL,
        applied_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (migration_id, statement_index)
      )`,
    );
  }

  private async appliedKeys(): Promise<Set<string>> {
    const result = await this.db.execute<{ migration_id: string; statement_index: number }>(
      sql`SELECT migration_id, statement_index FROM ${trackingTable}`,
    );
    return new Set(result.rows.map((row) => trackingKey(row.migration_id, row.statement_index)));
  }
}

function trackingKey(migrationId: string, index: number): string {
  return `${migrationId}#${String(index)}`;
}

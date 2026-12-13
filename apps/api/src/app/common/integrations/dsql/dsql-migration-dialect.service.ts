import { sql } from 'drizzle-orm';

import type { Database } from '../../models/database.model.ts';
import type { MigrationDialect } from '../../models/migration.model.ts';
import { isAsyncDdl } from '../../utils/migration-dialect.util.ts';
import { withOccRetry } from '../../utils/occ-retry.util.ts';

export class DsqlMigrationDialectService implements MigrationDialect {
  private readonly db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  prepare(statement: string): string {
    return statement;
  }

  async awaitCompletion(statement: string, rows: readonly Record<string, unknown>[]): Promise<void> {
    if (!isAsyncDdl(statement)) {
      return;
    }
    const jobId = rows[0]?.job_id;
    if (typeof jobId !== 'string' || jobId.length === 0) {
      throw new Error('async DDL returned no job id, so its completion cannot be confirmed');
    }
    // Recording the statement before its job finishes would mark a failed index build as applied.
    const result = await withOccRetry(() => this.db.execute(sql`CALL sys.wait_for_job(${jobId})`));
    const succeeded = Object.values(result.rows[0] ?? {})[0];
    if (succeeded !== true) {
      throw new Error(`async DDL job ${jobId} did not succeed`);
    }
  }
}

import type { MigrationDialect } from '../../models/migration.model.ts';
import { stripAsyncKeyword } from '../../utils/migration-dialect.util.ts';

export class PostgresMigrationDialectService implements MigrationDialect {
  prepare(statement: string): string {
    return stripAsyncKeyword(statement);
  }

  awaitCompletion(): Promise<void> {
    return Promise.resolve();
  }
}

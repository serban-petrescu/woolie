import { PostgreSqlContainer } from '@testcontainers/postgresql';
import type { TestProject } from 'vitest/node';

import { DSQL_DATABASE_NAME } from '../constants/database.constant.ts';
import { TEST_POSTGRES_IMAGE } from '../constants/test-database.constant.ts';
import { DatabaseConnectionService } from '../integrations/database/database-connection.service.ts';
import { MigrationRunnerService } from '../integrations/database/migration-runner.service.ts';
import { PostgresMigrationDialectService } from '../integrations/database/postgres-migration-dialect.service.ts';
import { ALL_MIGRATIONS } from '../migrations/all-migrations.ts';
import { parseTestDatabaseUri } from '../utils/test-database.util.ts';

declare module 'vitest' {
  export interface ProvidedContext {
    testDatabaseUri: string;
  }
}

export default async function setup(project: TestProject): Promise<() => Promise<void>> {
  const container = await new PostgreSqlContainer(TEST_POSTGRES_IMAGE)
    .withDatabase(DSQL_DATABASE_NAME)
    // DSQL runs every transaction under snapshot isolation; matching it makes write conflicts surface in tests.
    .withCommand(['postgres', '-c', 'default_transaction_isolation=repeatable read'])
    .start();
  const uri = container.getConnectionUri();

  const connection = new DatabaseConnectionService(parseTestDatabaseUri(uri));
  try {
    await new MigrationRunnerService(connection.db, new PostgresMigrationDialectService()).run(ALL_MIGRATIONS);
  } finally {
    await connection.close();
  }

  project.provide('testDatabaseUri', uri);
  return async () => {
    await container.stop();
  };
}

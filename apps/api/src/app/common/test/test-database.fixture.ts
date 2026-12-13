import { afterAll, inject } from 'vitest';

import { DatabaseConnectionService } from '../integrations/database/database-connection.service.ts';
import type { Database } from '../models/database.model.ts';
import { parseTestDatabaseUri } from '../utils/test-database.util.ts';

// One connection per test file, closed when the file finishes.
export function useTestDatabase(): Database {
  const connection = new DatabaseConnectionService(parseTestDatabaseUri(inject('testDatabaseUri')));
  afterAll(() => connection.close());
  return connection.db;
}

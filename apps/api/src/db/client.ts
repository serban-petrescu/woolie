import { withRetry } from '@aws/aurora-dsql-drizzle';
import { AuroraDSQLPool } from '@aws/aurora-dsql-node-postgres-connector';
import { drizzle } from 'drizzle-orm/node-postgres';

import * as schema from './schema.ts';

// The adapter's own drizzle() factory ships CommonJS types that clash with drizzle-orm's ESM types,
// so we build the stock node-postgres client on the connector pool and only borrow the adapter's retry.
export function createDatabase(options: { endpoint: string; user: string; region: string }) {
  const pool = new AuroraDSQLPool({
    host: options.endpoint,
    user: options.user,
    region: options.region,
    database: 'postgres',
    // Lambda reuses one connection per container; a larger pool only wastes DSQL connection quota.
    max: 1,
    options: '-c search_path=woolie',
  });
  return drizzle({ client: pool, schema });
}

export type Database = ReturnType<typeof createDatabase>;
export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];

export function transactionWithRetry<T>(db: Database, work: (tx: Transaction) => Promise<T>): Promise<T> {
  return withRetry(() => db.transaction(work));
}

import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

import type { DATABASE_ENGINES } from '../constants/database.constant.ts';
import type * as schema from '../entities/all-entities.ts';

export type DatabaseEngine = (typeof DATABASE_ENGINES)[number];

export type Database = NodePgDatabase<typeof schema>;
export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];
export type DatabaseExecutor = Database | Transaction;

export interface DatabaseConnectionOptions {
  engine: DatabaseEngine;
  host: string;
  port?: number | undefined;
  user: string;
  password?: string | undefined;
  region: string;
}

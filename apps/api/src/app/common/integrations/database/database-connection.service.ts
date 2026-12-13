import { AuroraDSQLPool } from '@aws/aurora-dsql-node-postgres-connector';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import { DSQL_DATABASE_NAME, WOOLIE_SCHEMA } from '../../constants/database.constant.ts';
import * as entities from '../../entities/all-entities.ts';
import type { Database, DatabaseConnectionOptions } from '../../models/database.model.ts';

// Lambda serves one request at a time per container, so a single connection is enough.
const POOL_SIZE = 1;

export class DatabaseConnectionService {
  private readonly pool: Pool;
  readonly db: Database;

  constructor(options: DatabaseConnectionOptions) {
    this.pool = createPool(options);
    this.db = drizzle({ client: this.pool, schema: entities });
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}

function createPool(options: DatabaseConnectionOptions): Pool {
  const searchPath = `-c search_path=${WOOLIE_SCHEMA}`;
  if (options.engine === 'dsql') {
    return new AuroraDSQLPool({
      host: options.host,
      user: options.user,
      region: options.region,
      database: DSQL_DATABASE_NAME,
      max: POOL_SIZE,
      options: searchPath,
    });
  }
  return new Pool({
    host: options.host,
    port: options.port,
    user: options.user,
    password: options.password,
    database: DSQL_DATABASE_NAME,
    max: POOL_SIZE,
    options: searchPath,
  });
}

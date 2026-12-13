import { migrate } from '@aws/aurora-dsql-drizzle';
import { AuroraDSQLPool } from '@aws/aurora-dsql-node-postgres-connector';
import { drizzle } from 'drizzle-orm/node-postgres';
import { join } from 'node:path';
import type { PoolClient } from 'pg';
import { z } from 'zod';

const env = z
  .object({
    AWS_REGION: z.string(),
    DSQL_ENDPOINT: z.string(),
    APP_DB_ROLE: z.string(),
    APP_IAM_ROLE_ARN: z.string(),
  })
  .parse(process.env);

const IDENTIFIER = /^[a-z_][a-z0-9_]*$/;
const IAM_ROLE_ARN = /^arn:aws:iam::\d{12}:role\/[\w+=,.@/-]+$/;

async function ensureAppRole(client: PoolClient): Promise<void> {
  // Interpolated into DDL, which cannot take bind parameters, so both values are validated first.
  if (!IDENTIFIER.test(env.APP_DB_ROLE) || !IAM_ROLE_ARN.test(env.APP_IAM_ROLE_ARN)) {
    throw new Error('invalid app role configuration');
  }
  const existing = await client.query('SELECT 1 FROM pg_roles WHERE rolname = $1', [env.APP_DB_ROLE]);
  if (existing.rowCount === 0) {
    await client.query(`CREATE ROLE ${env.APP_DB_ROLE} WITH LOGIN`);
  }
  const mapped = await client.query('SELECT 1 FROM sys.iam_pg_role_mappings WHERE pg_role_name = $1 AND arn = $2', [
    env.APP_DB_ROLE,
    env.APP_IAM_ROLE_ARN,
  ]);
  if (mapped.rowCount === 0) {
    await client.query(`AWS IAM GRANT ${env.APP_DB_ROLE} TO '${env.APP_IAM_ROLE_ARN}'`);
  }
  // Re-granted after every migration because DSQL has no default privileges for future tables.
  await client.query(`GRANT USAGE ON SCHEMA woolie TO ${env.APP_DB_ROLE}`);
  await client.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA woolie TO ${env.APP_DB_ROLE}`);
}

export async function handler(): Promise<{ applied: number }> {
  const pool = new AuroraDSQLPool({
    host: env.DSQL_ENDPOINT,
    user: 'admin',
    region: env.AWS_REGION,
    database: 'postgres',
    max: 1,
  });
  try {
    const db = drizzle({ client: pool });
    // The adapter's declarations reference drizzle-orm's CommonJS types; the runtime object is identical.
    const result = await migrate(db as unknown as Parameters<typeof migrate>[0], {
      migrationsFolder: join(import.meta.dirname, 'drizzle'),
    });
    if (!result.success) {
      throw new Error(`migration failed: ${result.error.message}`);
    }
    const client = await pool.connect();
    try {
      await ensureAppRole(client);
    } finally {
      client.release();
    }
    return { applied: result.appliedStatements };
  } finally {
    await pool.end();
  }
}

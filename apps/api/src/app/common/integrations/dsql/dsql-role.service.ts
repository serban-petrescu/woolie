import { sql } from 'drizzle-orm';

import { WOOLIE_SCHEMA } from '../../constants/database.constant.ts';
import type { Database } from '../../models/database.model.ts';
import { assertIamRoleArn, assertSqlIdentifier } from '../../utils/sql-identifier.util.ts';

// Maps a least-privilege database role onto the IAM role a runtime assumes, so the API never connects as admin.
export class DsqlRoleService {
  private readonly db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  async ensureAppRole(roleName: string, iamRoleArn: string): Promise<void> {
    // DDL cannot take bind parameters, so both values are validated before interpolation.
    const role = sql.identifier(assertSqlIdentifier(roleName));
    const arn = assertIamRoleArn(iamRoleArn);
    const schema = sql.identifier(WOOLIE_SCHEMA);

    const existing = await this.db.execute(sql`SELECT 1 FROM pg_roles WHERE rolname = ${roleName}`);
    if (existing.rows.length === 0) {
      await this.db.execute(sql`CREATE ROLE ${role} WITH LOGIN`);
    }
    const mapped = await this.db.execute(
      sql`SELECT 1 FROM sys.iam_pg_role_mappings WHERE pg_role_name = ${roleName} AND arn = ${arn}`,
    );
    if (mapped.rows.length === 0) {
      await this.db.execute(sql`AWS IAM GRANT ${role} TO ${sql.raw(`'${arn}'`)}`);
    }
    // DSQL has no default privileges, so grants are refreshed after every migration to cover new tables.
    await this.db.execute(sql`GRANT USAGE ON SCHEMA ${schema} TO ${role}`);
    await this.db.execute(sql`GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA ${schema} TO ${role}`);
  }
}

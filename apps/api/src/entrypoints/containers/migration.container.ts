import { APP_DATABASE_ROLE } from '@woolie/shared/constants/database.constant';

import { DatabaseConnectionService } from '../../app/common/integrations/database/database-connection.service.ts';
import { MigrationRunnerService } from '../../app/common/integrations/database/migration-runner.service.ts';
import { PostgresMigrationDialectService } from '../../app/common/integrations/database/postgres-migration-dialect.service.ts';
import { DsqlMigrationDialectService } from '../../app/common/integrations/dsql/dsql-migration-dialect.service.ts';
import { DsqlRoleService } from '../../app/common/integrations/dsql/dsql-role.service.ts';
import { ALL_MIGRATIONS } from '../../app/common/migrations/all-migrations.ts';
import type { Database } from '../../app/common/models/database.model.ts';
import {
  type MigrationEnvironment,
  migrationEnvironmentSchema,
} from '../../app/common/models/migration-environment.model.ts';
import type { MigrationDialect, MigrationResult } from '../../app/common/models/migration.model.ts';
import { EnvironmentService } from '../../app/common/services/environment.service.ts';
import { databaseOptionsFromEnvironment } from '../../app/common/utils/database-options.util.ts';
import { SpaceRepository } from '../../app/spaces/repositories/space.repository.ts';
import { SpaceService } from '../../app/spaces/services/space.service.ts';

export interface MigrationOutcome extends MigrationResult {
  seededSpaces: number;
}

export class MigrationContainer {
  private readonly environment: EnvironmentService<MigrationEnvironment>;
  private readonly db: Database;

  constructor(environment: EnvironmentService<MigrationEnvironment>, db: Database) {
    this.environment = environment;
    this.db = db;
  }

  async migrate(): Promise<MigrationOutcome> {
    const result = await new MigrationRunnerService(this.db, this.dialect()).run(ALL_MIGRATIONS);
    await this.grantAppRole();
    const seededSpaces = await new SpaceService(new SpaceRepository(this.db)).ensureDefaults();
    return { ...result, seededSpaces };
  }

  private dialect(): MigrationDialect {
    return this.environment.get('DB_ENGINE') === 'dsql'
      ? new DsqlMigrationDialectService(this.db)
      : new PostgresMigrationDialectService();
  }

  private async grantAppRole(): Promise<void> {
    if (this.environment.get('DB_ENGINE') !== 'dsql') {
      return;
    }
    await new DsqlRoleService(this.db).ensureAppRole(APP_DATABASE_ROLE, this.environment.get('APP_IAM_ROLE_ARN'));
  }
}

export async function runMigrationsFromEnvironment(): Promise<MigrationOutcome> {
  const environment = new EnvironmentService(migrationEnvironmentSchema);
  const connection = new DatabaseConnectionService(databaseOptionsFromEnvironment(environment));
  try {
    return await new MigrationContainer(environment, connection.db).migrate();
  } finally {
    await connection.close();
  }
}

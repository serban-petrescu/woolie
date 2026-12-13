import type { CommonEnvironment } from '../models/common-environment.model.ts';
import type { DatabaseConnectionOptions } from '../models/database.model.ts';
import type { EnvironmentService } from '../services/environment.service.ts';

export function databaseOptionsFromEnvironment(
  environment: EnvironmentService<CommonEnvironment>,
): DatabaseConnectionOptions {
  return {
    engine: environment.get('DB_ENGINE'),
    host: environment.get('DB_HOST'),
    port: environment.getOptional('DB_PORT'),
    user: environment.get('DB_USER'),
    password: environment.getOptional('DB_PASSWORD'),
    region: environment.get('AWS_REGION'),
  };
}

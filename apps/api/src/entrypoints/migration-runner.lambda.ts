import { runMigrationsFromEnvironment } from './containers/migration.container.ts';

export const handler = runMigrationsFromEnvironment;

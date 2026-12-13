import type { DatabaseConnectionOptions } from '../models/database.model.ts';

export function parseTestDatabaseUri(uri: string): DatabaseConnectionOptions {
  const url = new URL(uri);
  return {
    engine: 'postgres',
    host: url.hostname,
    port: Number(url.port),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    region: 'local',
  };
}

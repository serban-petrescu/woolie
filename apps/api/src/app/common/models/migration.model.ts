export interface Migration {
  // Sortable and stable; used as the tracking key, so never rename an applied migration.
  id: string;
  // DSQL dialect, one DDL per entry: DSQL runs each DDL statement in its own transaction.
  statements: readonly string[];
}

export interface MigrationResult {
  appliedStatements: number;
  skippedStatements: number;
}

export interface MigrationDialect {
  // Rewrites a DSQL statement into what this engine accepts.
  prepare(statement: string): string;
  // Blocks until the background work a statement started is finished, if the engine has any.
  awaitCompletion(statement: string, rows: readonly Record<string, unknown>[]): Promise<void>;
}

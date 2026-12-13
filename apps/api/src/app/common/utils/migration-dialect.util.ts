import { ASYNC_DDL_PATTERN } from '../constants/migration.constant.ts';

export function isAsyncDdl(statement: string): boolean {
  return ASYNC_DDL_PATTERN.test(statement);
}

// Postgres has no ASYNC DDL; its synchronous form has identical end state.
export function stripAsyncKeyword(statement: string): string {
  return statement
    .replace(/^(\s*CREATE\s+(?:UNIQUE\s+)?INDEX)\s+ASYNC\b/i, '$1')
    .replace(/^(\s*ALTER\s+TABLE)\s+ASYNC\b/i, '$1');
}

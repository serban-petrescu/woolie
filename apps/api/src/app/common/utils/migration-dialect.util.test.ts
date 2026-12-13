import { describe, expect, it } from 'vitest';

import { isAsyncDdl, stripAsyncKeyword } from './migration-dialect.util.ts';

describe('migration dialect', () => {
  it.each([
    ['CREATE INDEX ASYNC "a" ON "t"("c")', 'CREATE INDEX "a" ON "t"("c")'],
    ['CREATE UNIQUE INDEX ASYNC "a" ON "t"("c")', 'CREATE UNIQUE INDEX "a" ON "t"("c")'],
    ['ALTER TABLE ASYNC "t" VALIDATE CONSTRAINT "f"', 'ALTER TABLE "t" VALIDATE CONSTRAINT "f"'],
  ])('strips ASYNC from %s', (input, expected) => {
    expect(isAsyncDdl(input)).toBe(true);
    expect(stripAsyncKeyword(input)).toBe(expected);
  });

  it('leaves synchronous statements alone', () => {
    const statement = 'CREATE TABLE "woolie"."async_jobs" ("id" text)';
    expect(isAsyncDdl(statement)).toBe(false);
    expect(stripAsyncKeyword(statement)).toBe(statement);
  });
});

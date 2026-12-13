import { describe, expect, it } from 'vitest';

import { assertIamRoleArn, assertSqlIdentifier } from './sql-identifier.util.ts';

describe('sql identifier guards', () => {
  it('accepts simple identifiers', () => {
    expect(assertSqlIdentifier('woolie_app')).toBe('woolie_app');
  });

  it.each(['Woolie', '1role', 'role; drop', 'role"x', ''])('rejects %j', (value) => {
    expect(() => assertSqlIdentifier(value)).toThrow();
  });

  it('accepts IAM role ARNs and rejects anything with quotes', () => {
    expect(assertIamRoleArn('arn:aws:iam::123456789012:role/WoolieApp-Api')).toBeDefined();
    expect(() => assertIamRoleArn("arn:aws:iam::123456789012:role/x'; DROP")).toThrow();
    expect(() => assertIamRoleArn('arn:aws:iam::123456789012:user/x')).toThrow();
  });
});

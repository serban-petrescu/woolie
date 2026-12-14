import { describe, expect, it } from 'vitest';

import { toLoggableError } from './error-log.util.ts';

describe('toLoggableError', () => {
  it('keeps the message, SQLSTATE code, and cause chain', () => {
    const driverError = Object.assign(new Error('relation "core_users" does not exist'), {
      code: '42P01',
      table: 'core_users',
    });
    const loggable = toLoggableError(new Error('Failed query', { cause: driverError }));

    expect(loggable.message).toBe('Failed query');
    expect(loggable.cause).toMatchObject({
      message: 'relation "core_users" does not exist',
      driver: { code: '42P01', table: 'core_users' },
    });
  });

  it('drops driver fields that can carry row values', () => {
    const driverError = Object.assign(new Error('duplicate key value violates unique constraint'), {
      code: '23505',
      detail: 'Key (email)=(serban@example.test) already exists.',
      where: 'SQL statement with $1',
    });
    const serialized = JSON.stringify(toLoggableError(driverError));

    expect(serialized).toContain('23505');
    expect(serialized).not.toContain('serban@example.test');
    expect(serialized).not.toContain('SQL statement');
  });

  it('handles non-error throws', () => {
    expect(toLoggableError('boom')).toEqual({ name: 'NonError', message: 'boom' });
  });
});

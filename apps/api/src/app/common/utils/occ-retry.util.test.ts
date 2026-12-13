import { describe, expect, it, vi } from 'vitest';

import { isOccConflict, withOccRetry } from './occ-retry.util.ts';

function pgError(code: string): Error {
  return Object.assign(new Error(code), { code });
}

describe('isOccConflict', () => {
  it.each(['OC000', 'OC001', '40001'])('recognizes %s', (code) => {
    expect(isOccConflict(pgError(code))).toBe(true);
  });

  it('finds the code on a wrapped cause', () => {
    expect(isOccConflict(new Error('query failed', { cause: pgError('OC000') }))).toBe(true);
  });

  it('ignores other errors', () => {
    expect(isOccConflict(pgError('23505'))).toBe(false);
    expect(isOccConflict(new Error('boom'))).toBe(false);
  });
});

describe('withOccRetry', () => {
  it('retries conflicts until success', async () => {
    const work = vi.fn().mockRejectedValueOnce(pgError('OC000')).mockResolvedValueOnce('done');
    await expect(withOccRetry(work)).resolves.toBe('done');
    expect(work).toHaveBeenCalledTimes(2);
  });

  it('does not retry other errors', async () => {
    const work = vi.fn().mockRejectedValue(pgError('23505'));
    await expect(withOccRetry(work)).rejects.toThrow('23505');
    expect(work).toHaveBeenCalledTimes(1);
  });

  it('gives up after the attempt budget', async () => {
    const work = vi.fn().mockRejectedValue(pgError('40001'));
    await expect(withOccRetry(work, 2)).rejects.toThrow('40001');
    expect(work).toHaveBeenCalledTimes(2);
  });
});

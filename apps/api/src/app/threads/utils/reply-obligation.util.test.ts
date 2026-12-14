import { describe, expect, it } from 'vitest';

import { owesReply } from './reply-obligation.util.ts';

describe('owesReply', () => {
  it('owes a reply when a human wrote in the batch', () => {
    expect(owesReply([{ authorKind: 'system' }, { authorKind: 'human' }])).toBe(true);
  });

  it('owes nothing for system-only batches', () => {
    expect(owesReply([{ authorKind: 'system' }])).toBe(false);
    expect(owesReply([])).toBe(false);
  });
});

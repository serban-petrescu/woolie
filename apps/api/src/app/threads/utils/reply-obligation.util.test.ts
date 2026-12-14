import { describe, expect, it } from 'vitest';

import { owesReply } from './reply-obligation.util.ts';

describe('owesReply', () => {
  it('owes a reply when a human wrote in the batch', () => {
    expect(owesReply([{ role: 'event' }, { role: 'user' }])).toBe(true);
  });

  it('owes nothing for event or system batches', () => {
    expect(owesReply([{ role: 'event' }, { role: 'system' }])).toBe(false);
    expect(owesReply([])).toBe(false);
  });
});

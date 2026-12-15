import { describe, expect, it } from 'vitest';

import { splitIntoBatches, truncateMessage } from './log-batch.util.ts';

describe('truncateMessage', () => {
  it('leaves a message within budget untouched', () => {
    expect(truncateMessage('short', 100)).toBe('short');
  });

  it('cuts an oversized message to the budget and marks it', () => {
    const truncated = truncateMessage('x'.repeat(500), 100);
    expect(Buffer.byteLength(truncated)).toBeLessThanOrEqual(100);
    expect(truncated.endsWith('…[truncated]')).toBe(true);
  });

  it('never leaves half of a multi-byte character', () => {
    const truncated = truncateMessage('é'.repeat(200), 101);
    expect(truncated).not.toContain('\uFFFD');
    expect(Buffer.byteLength(truncated)).toBeLessThanOrEqual(101);
  });
});

describe('splitIntoBatches', () => {
  const line = (bytes: number) => ({ timestamp: 1, message: 'x'.repeat(bytes) });

  it('keeps every batch under the byte cap, counting per-event overhead', () => {
    const batches = splitIntoBatches([line(40), line(40), line(40)], 140);
    expect(batches.map((batch) => batch.length)).toEqual([2, 1]);
  });

  it('keeps lines in order and loses none', () => {
    const lines = Array.from({ length: 10 }, (_, index) => ({ timestamp: index, message: 'y'.repeat(30) }));
    expect(splitIntoBatches(lines, 120).flat()).toEqual(lines);
  });
});

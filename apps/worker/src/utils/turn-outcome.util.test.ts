import { describe, expect, it } from 'vitest';

import { modelErrorOf } from './turn-outcome.util.ts';

describe('modelErrorOf', () => {
  it('reports the error of a run whose last assistant message failed', () => {
    expect(
      modelErrorOf([
        { role: 'user', content: 'hi' },
        { role: 'assistant', stopReason: 'error', errorMessage: '400: store: Extra inputs are not permitted' },
      ]),
    ).toBe('400: store: Extra inputs are not permitted');
  });

  it('accepts a run that ended normally', () => {
    expect(modelErrorOf([{ role: 'assistant', stopReason: 'stop' }])).toBeUndefined();
    expect(
      modelErrorOf([
        { role: 'assistant', stopReason: 'error' },
        { role: 'assistant', stopReason: 'stop' },
      ]),
    ).toBeUndefined();
  });

  it('accepts a run with no assistant message yet', () => {
    expect(modelErrorOf([{ role: 'user', content: 'hi' }])).toBeUndefined();
  });
});

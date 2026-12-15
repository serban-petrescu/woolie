import { describe, expect, it } from 'vitest';

import { reflectionRequest } from './reflection.constant.ts';

describe('reflectionRequest', () => {
  it('names the thread and nothing else, so the skill carries the method', () => {
    expect(reflectionRequest(['k7m2p9x4q2'])).toBe('Reflect on thread k7m2p9x4q2.');
  });
});

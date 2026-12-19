import { describe, expect, it } from 'vitest';

import { reflectionRequest, reflectionTitle } from './reflection.constant.ts';

describe('reflectionRequest', () => {
  it('names the thread and nothing else, so the skill carries the method', () => {
    expect(reflectionRequest(['k7m2p9x4q2'])).toBe('Reflect on thread k7m2p9x4q2.');
  });

  it('names every thread of a set', () => {
    expect(reflectionRequest(['k7m2p9x4q2', 'a1b2c3d4e5'])).toBe('Reflect on threads k7m2p9x4q2, a1b2c3d4e5.');
  });
});

describe('reflectionTitle', () => {
  it('names a single thread', () => {
    expect(reflectionTitle(['k7m2p9x4q2'])).toBe('Reflection on k7m2p9x4q2');
  });

  it('counts several threads', () => {
    expect(reflectionTitle(['k7m2p9x4q2', 'a1b2c3d4e5'])).toBe('Reflection on 2 threads');
  });
});

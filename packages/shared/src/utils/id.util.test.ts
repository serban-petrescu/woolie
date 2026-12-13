import { describe, expect, it } from 'vitest';

import { isId, isThreadId, newChildThreadId, newId, newRootThreadId } from './id.util.ts';

describe('ids', () => {
  it('creates prefixed flat ids', () => {
    const id = newId('task');
    expect(id).toMatch(/^tsk_[0-9a-hjkmnp-tv-z]{12}$/);
    expect(isId('task', id)).toBe(true);
    expect(isId('user', id)).toBe(false);
  });

  it('never emits ambiguous characters', () => {
    const sample = Array.from({ length: 2000 }, () => newId('message')).join('');
    expect(sample.slice(4)).not.toMatch(/[ilou]/);
  });

  it('builds hierarchical thread ids', () => {
    const root = newRootThreadId();
    const child = newChildThreadId(root);
    const grandchild = newChildThreadId(child);
    expect(isThreadId(root)).toBe(true);
    expect(child.startsWith(`${root}/`)).toBe(true);
    expect(isThreadId(grandchild)).toBe(true);
    expect(isThreadId(`${root}/`)).toBe(false);
    expect(isThreadId('ABCDEFGHJK')).toBe(false);
  });
});

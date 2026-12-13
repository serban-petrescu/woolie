import { describe, expect, it } from 'vitest';

import { resolveEnvironment } from './environments.config.ts';

describe('resolveEnvironment', () => {
  it('marks dev as persistent', () => {
    expect(resolveEnvironment('dev', 'dev')).toMatchObject({ envName: 'dev', persistent: true });
  });

  it('accepts pr<N> environments as ephemeral', () => {
    expect(resolveEnvironment('dev', 'pr12')).toMatchObject({ envName: 'pr12', persistent: false });
  });

  it('rejects unknown stages and arbitrary environment names', () => {
    expect(() => resolveEnvironment('staging', 'dev')).toThrow('unknown stage');
    expect(() => resolveEnvironment('dev', 'scratch')).toThrow('neither persistent nor');
  });
});

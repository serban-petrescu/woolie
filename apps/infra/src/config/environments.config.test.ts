import { describe, expect, it } from 'vitest';

import { resolveEnvironment } from './environments.config.ts';

const target = { account: '123456789012', region: 'eu-central-1' };

describe('resolveEnvironment', () => {
  it('marks dev as persistent', () => {
    expect(resolveEnvironment({ stage: 'dev', envName: 'dev', ...target })).toMatchObject({ persistent: true });
  });

  it('accepts pr<N> environments as ephemeral', () => {
    expect(resolveEnvironment({ stage: 'dev', envName: 'pr12', ...target })).toMatchObject({ persistent: false });
  });

  it('rejects arbitrary environment names', () => {
    expect(() => resolveEnvironment({ stage: 'dev', envName: 'scratch', ...target })).toThrow('neither persistent nor');
  });

  it('requires an explicit target account and region', () => {
    expect(() =>
      resolveEnvironment({ stage: 'dev', envName: 'dev', account: undefined, region: 'eu-central-1' }),
    ).toThrow('account and region');
  });
});

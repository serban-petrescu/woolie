import { describe, expect, it } from 'vitest';

import { toRepositoryRelativeSource } from './source-map.util.ts';

describe('toRepositoryRelativeSource', () => {
  it('rebases a path relative to the map onto the repository root', () => {
    expect(
      toRepositoryRelativeSource(
        '../../../home/me/woolie/apps/api/src/entrypoints/migration-runner.lambda.ts',
        '/tmp/cdk/asset.abc',
        '/home/me/woolie',
        'posix',
      ),
    ).toBe('apps/api/src/entrypoints/migration-runner.lambda.ts');
  });

  it('rebases a relative path on Windows to forward slashes', () => {
    expect(
      toRepositoryRelativeSource(
        '../../../../personal/woolie/apps/api/src/entrypoints/migration-runner.lambda.ts',
        'D:\\tmp\\cdk\\asset.abc',
        'D:\\personal\\woolie',
        'win32',
      ),
    ).toBe('apps/api/src/entrypoints/migration-runner.lambda.ts');
  });

  it('reads a file URL that esbuild writes when the output is on another drive', () => {
    expect(
      toRepositoryRelativeSource(
        'file:///D:/personal/woolie/apps/api/src/entrypoints/migration-runner.lambda.ts',
        'C:\\Users\\serba\\AppData\\Local\\Temp\\wf-fvddqI\\asset.890aac-building',
        'D:\\personal\\woolie',
        'win32',
      ),
    ).toBe('apps/api/src/entrypoints/migration-runner.lambda.ts');
  });

  it('reads a file URL on POSIX too', () => {
    expect(
      toRepositoryRelativeSource(
        'file:///home/me/woolie/node_modules/pg/lib/index.js',
        '/tmp/cdk/asset.abc',
        '/home/me/woolie',
        'posix',
      ),
    ).toBe('node_modules/pg/lib/index.js');
  });
});

import { describe, expect, it } from 'vitest';

import { scrubEnvironment } from './scrub-environment.util.ts';

describe('scrubEnvironment', () => {
  it('removes runner and cloud credentials but keeps what the agent needs', () => {
    const env: NodeJS.ProcessEnv = {
      ACTIONS_ID_TOKEN_REQUEST_URL: 'https://example',
      ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'secret',
      ACTIONS_RUNTIME_TOKEN: 'secret',
      GITHUB_TOKEN: 'secret',
      AWS_ACCESS_KEY_ID: 'secret',
      WOOLIE_API_URL: 'https://api',
      WOOLIE_TASK_TOKEN: 'task',
      GH_TOKEN: 'scoped',
      PATH: '/usr/bin',
    };

    const removed = scrubEnvironment(env);

    expect(env).toEqual({
      WOOLIE_API_URL: 'https://api',
      WOOLIE_TASK_TOKEN: 'task',
      GH_TOKEN: 'scoped',
      PATH: '/usr/bin',
    });
    expect(removed).toHaveLength(5);
  });
});

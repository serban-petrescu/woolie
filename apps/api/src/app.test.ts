import { describe, expect, it } from 'vitest';

import { createApp } from './app.ts';
import type { TokenVerifier } from './auth/cognito.ts';
import type { ApiConfig } from './config.ts';
import type { Database } from './db/client.ts';

const config: ApiConfig = {
  AWS_REGION: 'eu-central-1',
  WOOLIE_ENV: 'test',
  DSQL_ENDPOINT: 'cluster.dsql.eu-central-1.on.aws',
  DSQL_USER: 'woolie_app',
  COGNITO_USER_POOL_ID: 'eu-central-1_pool',
  COGNITO_CLIENT_ID: 'client',
  COGNITO_DOMAIN: 'https://woolie.auth.eu-central-1.amazoncognito.com',
};

const rejectingVerifier: TokenVerifier = {
  verify: () => Promise.reject(new Error('invalid')),
};

// Requests in these tests never reach the database; any call fails the test loudly.
const unreachableDb = new Proxy(Object.create(null) as object, {
  get() {
    throw new Error('database must not be touched');
  },
}) as Database;

const app = createApp({ config, db: unreachableDb, verifier: rejectingVerifier });

describe('api', () => {
  it('serves auth config without a token', async () => {
    const response = await app.request('/v1/auth-config');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      region: 'eu-central-1',
      cognitoDomain: config.COGNITO_DOMAIN,
      clientId: 'client',
    });
  });

  it('rejects /v1/me without a token', async () => {
    const response = await app.request('/v1/me');
    expect(response.status).toBe(401);
  });

  it('rejects /v1/me with an invalid token', async () => {
    const response = await app.request('/v1/me', { headers: { authorization: 'Bearer nope' } });
    expect(response.status).toBe(401);
  });

  it('fails closed on unknown paths', async () => {
    expect((await app.request('/agent/v1/anything')).status).toBe(404);
    expect((await app.request('/v1/unknown')).status).toBe(404);
  });
});

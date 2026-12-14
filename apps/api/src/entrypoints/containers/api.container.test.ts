import { drizzle } from 'drizzle-orm/node-postgres';
import { describe, expect, it } from 'vitest';

import * as entities from '../../app/common/entities/all-entities.ts';
import type { TokenVerifier } from '../../app/common/integrations/cognito/cognito-token-verifier.service.ts';
import { apiEnvironmentSchema } from '../../app/common/models/api-environment.model.ts';
import { EnvironmentService } from '../../app/common/services/environment.service.ts';
import { UnauthorizedError } from '../../app/common/utils/errors.ts';
import { NoopTaskDispatcherService } from '../../app/tasks/services/noop-task-dispatcher.service.ts';
import { buildApiApp } from './api.container.ts';

const environment = new EnvironmentService(apiEnvironmentSchema, {
  WOOLIE_ENV: 'test',
  AWS_REGION: 'eu-central-1',
  DB_ENGINE: 'postgres',
  DB_HOST: 'localhost',
  DB_USER: 'test',
  COGNITO_USER_POOL_ID: 'eu-central-1_pool',
  COGNITO_CLIENT_ID: 'client',
  COGNITO_DOMAIN: 'https://woolie.auth.eu-central-1.amazoncognito.com',
  SESSION_BUCKET: 'woolie-test-sessions',
  AGENT_LOG_GROUP: 'woolie-test-agent',
});

const unreachable = (): Promise<never> => Promise.reject(new Error('must not be called by these tests'));

const rejectingVerifier: TokenVerifier = {
  verify: () => Promise.reject(new UnauthorizedError('invalid token')),
};

// These routes reject before any query runs; a mock client fails loudly if one ever does.
const app = buildApiApp({
  environment,
  db: drizzle.mock({ schema: entities }),
  tokenVerifier: rejectingVerifier,
  taskDispatcher: new NoopTaskDispatcherService(),
  // Only the task-token signing key is read; a fixed test key lets real token verification run.
  secrets: { read: (_name, schema) => Promise.resolve(schema.parse({ signingKey: 'k'.repeat(48) })) },
  github: { worker: unreachable, installationToken: unreachable, dispatchWorkflow: unreachable },
  githubOidc: { verify: () => Promise.reject(new UnauthorizedError('invalid GitHub token')) },
});

describe('api routing', () => {
  it('serves the public auth config', async () => {
    const response = await app.request('/v1/auth-config');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      region: 'eu-central-1',
      cognitoDomain: 'https://woolie.auth.eu-central-1.amazoncognito.com',
      clientId: 'client',
    });
  });

  it.each(['/v1/me', '/v1/spaces', '/v1/threads'])('rejects %s without a token', async (path) => {
    expect((await app.request(path)).status).toBe(401);
  });

  it('rejects an invalid token', async () => {
    const response = await app.request('/v1/me', { headers: { authorization: 'Bearer invalid' } });
    expect(response.status).toBe(401);
  });

  it.each(['/agent/v1/task', '/agent/v1/task/replies'])('rejects %s without a task token', async (path) => {
    expect((await app.request(path)).status).toBe(401);
  });

  it('rejects a human token on the agent plane', async () => {
    const response = await app.request('/agent/v1/task', { headers: { authorization: 'Bearer human-id-token' } });
    expect(response.status).toBe(401);
  });

  it.each(['/v1/unknown', '/agent/v2/task', '/webhooks/github'])('fails closed on %s', async (path) => {
    expect((await app.request(path)).status).toBe(404);
  });
});

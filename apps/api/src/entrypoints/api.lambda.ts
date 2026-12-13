import { handle } from '@hono/aws-lambda';

import { createApp } from '../app.ts';
import { createCognitoVerifier } from '../auth/cognito.ts';
import { loadConfig } from '../config.ts';
import { createDatabase } from '../db/client.ts';

const config = loadConfig();

const app = createApp({
  config,
  db: createDatabase({ endpoint: config.DSQL_ENDPOINT, user: config.DSQL_USER, region: config.AWS_REGION }),
  verifier: createCognitoVerifier(config.COGNITO_USER_POOL_ID, config.COGNITO_CLIENT_ID),
});

export const handler = handle(app);

import { z } from 'zod';

import { commonEnvironmentSchema } from './common-environment.model.ts';

export const apiEnvironmentSchema = commonEnvironmentSchema.extend({
  COGNITO_USER_POOL_ID: z.string(),
  COGNITO_CLIENT_ID: z.string(),
  COGNITO_DOMAIN: z.url(),
});

export type ApiEnvironment = z.infer<typeof apiEnvironmentSchema>;

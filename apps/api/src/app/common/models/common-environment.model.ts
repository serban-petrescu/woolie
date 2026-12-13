import { z } from 'zod';

import { DATABASE_ENGINES } from '../constants/database.constant.ts';

export const commonEnvironmentSchema = z.object({
  WOOLIE_ENV: z.string().min(2),
  AWS_REGION: z.string(),
  DB_ENGINE: z.enum(DATABASE_ENGINES),
  DB_HOST: z.string(),
  DB_PORT: z.coerce.number().int().positive().optional(),
  DB_USER: z.string(),
  // Only the local Postgres engine uses a password; DSQL authenticates with short-lived IAM tokens.
  DB_PASSWORD: z.string().optional(),
});

export type CommonEnvironment = z.infer<typeof commonEnvironmentSchema>;

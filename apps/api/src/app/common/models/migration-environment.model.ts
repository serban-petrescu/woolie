import { z } from 'zod';

import { commonEnvironmentSchema } from './common-environment.model.ts';

export const migrationEnvironmentSchema = commonEnvironmentSchema.extend({
  // IAM role the API assumes; mapped onto the least-privilege app database role on DSQL.
  APP_IAM_ROLE_ARN: z.string().optional(),
});

export type MigrationEnvironment = z.infer<typeof migrationEnvironmentSchema>;

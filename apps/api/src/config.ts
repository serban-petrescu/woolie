import { z } from 'zod';

const envSchema = z.object({
  AWS_REGION: z.string(),
  WOOLIE_ENV: z.string(),
  DSQL_ENDPOINT: z.string(),
  DSQL_USER: z.string().default('woolie_app'),
  COGNITO_USER_POOL_ID: z.string(),
  COGNITO_CLIENT_ID: z.string(),
  COGNITO_DOMAIN: z.url(),
});

export type ApiConfig = z.infer<typeof envSchema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ApiConfig {
  return envSchema.parse(env);
}

import { z } from 'zod';

// Everything that ties a Woolie deployment to a GitHub account lives in these secrets, so a fork
// points its own deployment at its own App and repository without editing code.
export const githubAppSecretSchema = z.object({
  appId: z.coerce.string(),
  privateKey: z.string().startsWith('-----BEGIN'),
});

// Commits are authored as the App's bot user: `<botUserId>+<slug>[bot]@users.noreply.github.com`.
export const githubBotIdentitySchema = z.object({
  slug: z.string(),
  botUserId: z.coerce.string(),
});

export const githubWorkerSecretSchema = z.object({
  owner: z.string(),
  bot: githubBotIdentitySchema,
  repository: z.string(),
  repositoryId: z.coerce.string(),
  installationId: z.coerce.string(),
  workflow: z.string(),
  ref: z.string(),
});

// The model gateway and the model each tier runs on are part of a deployment, not of the code.
export const modelGatewaySecretSchema = z.object({
  apiKey: z.string().min(1),
  baseUrl: z.url(),
  smartModel: z.string().min(1),
});

export const taskTokenSecretSchema = z.object({
  signingKey: z.string().min(32),
});

export type GithubAppSecret = z.infer<typeof githubAppSecretSchema>;
export type GithubWorkerSecret = z.infer<typeof githubWorkerSecretSchema>;
export type ModelGatewaySecret = z.infer<typeof modelGatewaySecretSchema>;
export type TaskTokenSecret = z.infer<typeof taskTokenSecretSchema>;

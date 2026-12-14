import { z } from 'zod';

// Everything that ties a Woolie deployment to a GitHub account lives in these secrets, so a fork
// points its own deployment at its own App and repository without editing code.
export const githubAppSecretSchema = z.object({
  appId: z.coerce.string(),
  privateKey: z.string().startsWith('-----BEGIN'),
});

export const githubWorkerSecretSchema = z.object({
  owner: z.string(),
  repository: z.string(),
  repositoryId: z.coerce.string(),
  installationId: z.coerce.string(),
  workflow: z.string(),
  ref: z.string(),
});

export const truefoundrySecretSchema = z.object({
  apiKey: z.string().min(1),
  baseUrl: z.url(),
});

export const taskTokenSecretSchema = z.object({
  signingKey: z.string().min(32),
});

export type GithubAppSecret = z.infer<typeof githubAppSecretSchema>;
export type GithubWorkerSecret = z.infer<typeof githubWorkerSecretSchema>;
export type TruefoundrySecret = z.infer<typeof truefoundrySecretSchema>;
export type TaskTokenSecret = z.infer<typeof taskTokenSecretSchema>;

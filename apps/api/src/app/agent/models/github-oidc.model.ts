import { z } from 'zod';

// GitHub's OIDC token claims we rely on; ids are compared as strings because GitHub emits them as strings.
export const githubOidcClaimsSchema = z.object({
  repository_id: z.string(),
  run_id: z.string(),
  workflow_ref: z.string(),
  ref: z.string(),
});

export type GithubOidcClaims = z.infer<typeof githubOidcClaimsSchema>;

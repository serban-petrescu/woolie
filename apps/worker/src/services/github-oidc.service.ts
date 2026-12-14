import { z } from 'zod';

const oidcResponseSchema = z.object({ value: z.string() });

// Requests the job's OIDC token from the runner; only possible while the runner's request credentials are present.
export async function requestGithubOidcToken(
  requestUrl: string,
  requestToken: string,
  audience: string,
): Promise<string> {
  const url = new URL(requestUrl);
  url.searchParams.set('audience', audience);
  const response = await fetch(url, { headers: { authorization: `Bearer ${requestToken}` } });
  if (!response.ok) {
    throw new Error(`GitHub OIDC token request returned ${String(response.status)}`);
  }
  return oidcResponseSchema.parse(await response.json()).value;
}

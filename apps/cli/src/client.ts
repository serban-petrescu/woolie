import { createORPCClient } from '@orpc/client';
import type { ContractRouterClient } from '@orpc/contract';
import { OpenAPILink } from '@orpc/openapi-client/fetch';
import { type Contract, contract } from '@woolie/shared/contract';

import { type Credentials, loadCredentials, saveCredentials } from './credentials.ts';
import { refreshTokens } from './oauth.ts';

export type WoolieClient = ContractRouterClient<Contract>;

export function createClient(apiUrl: string, token?: () => Promise<string>): WoolieClient {
  const link = new OpenAPILink(contract, {
    url: apiUrl,
    headers: async () => (token ? { authorization: `Bearer ${await token()}` } : {}),
  });
  return createORPCClient(link);
}

async function freshToken(credentials: Credentials): Promise<string> {
  if (Date.now() < credentials.expiresAt) {
    return credentials.idToken;
  }
  const tokens = await refreshTokens(
    { cognitoDomain: credentials.cognitoDomain, clientId: credentials.clientId, region: '' },
    credentials.refreshToken,
  );
  Object.assign(credentials, tokens);
  await saveCredentials(credentials);
  return credentials.idToken;
}

export async function authenticatedClient(): Promise<WoolieClient> {
  const credentials = await loadCredentials();
  if (!credentials) {
    throw new Error('Not logged in. Run `woolie login --api <url>` first.');
  }
  return createClient(credentials.apiUrl, () => freshToken(credentials));
}

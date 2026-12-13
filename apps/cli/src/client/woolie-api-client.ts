import { createORPCClient } from '@orpc/client';
import type { ContractRouterClient } from '@orpc/contract';
import { OpenAPILink } from '@orpc/openapi-client/fetch';
import { type WoolieContract, woolieContract } from '@woolie/shared/api/woolie.contract';

export type WoolieApiClient = ContractRouterClient<WoolieContract>;

export function createWoolieApiClient(apiUrl: string, idToken?: () => Promise<string>): WoolieApiClient {
  const link = new OpenAPILink(woolieContract, {
    url: apiUrl,
    headers: async () => (idToken ? { authorization: `Bearer ${await idToken()}` } : {}),
  });
  return createORPCClient(link);
}

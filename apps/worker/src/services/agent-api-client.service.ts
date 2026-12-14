import { createORPCClient } from '@orpc/client';
import type { ContractRouterClient } from '@orpc/contract';
import { OpenAPILink } from '@orpc/openapi-client/fetch';
import { type AgentContract, agentContract } from '@woolie/shared/api/agent/contracts/agent.contract';

export type AgentApiClient = ContractRouterClient<AgentContract>;

export function createAgentApiClient(apiUrl: string, taskToken?: string): AgentApiClient {
  const link = new OpenAPILink(agentContract, {
    url: apiUrl,
    headers: () => (taskToken ? { authorization: `Bearer ${taskToken}` } : {}),
  });
  return createORPCClient(link);
}

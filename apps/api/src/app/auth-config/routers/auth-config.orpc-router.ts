import { implement } from '@orpc/server';
import { authConfigContract } from '@woolie/shared/api/auth-config/contracts/auth-config.contract';

import type { ApiContext } from '../../common/orpc/context.ts';
import type { AuthConfig } from '../models/auth-config.model.ts';

export function buildAuthConfigOrpcRouter(authConfig: AuthConfig) {
  const routes = implement(authConfigContract).$context<ApiContext>();

  return {
    get: routes.get.handler(() => authConfig),
  };
}

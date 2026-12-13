import { implement } from '@orpc/server';
import { spaceContract } from '@woolie/shared/api/spaces/contracts/space.contract';

import type { AuthenticationMiddleware } from '../../common/middleware/authentication.middleware.ts';
import type { ApiContext } from '../../common/orpc/context.ts';
import type { SpaceService } from '../services/space.service.ts';
import { toSpaceResponse } from '../utils/space-response.util.ts';

export function buildSpaceOrpcRouter(spaceService: SpaceService, authenticated: AuthenticationMiddleware) {
  const spaces = implement(spaceContract).$context<ApiContext>().use(authenticated);

  return {
    list: spaces.list.handler(async () => ({ spaces: (await spaceService.list()).map(toSpaceResponse) })),
  };
}

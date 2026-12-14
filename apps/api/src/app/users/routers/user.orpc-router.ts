import { implement } from '@orpc/server';
import { userContract } from '@woolie/shared/api/users/contracts/user.contract';

import type { AuthenticationMiddleware } from '../../common/middleware/authentication.middleware.ts';
import type { ApiContext } from '../../common/orpc/context.ts';
import type { UserService } from '../services/user.service.ts';
import { toUserResponse } from '../utils/user-response.util.ts';

export function buildUserOrpcRouter(userService: UserService, authenticated: AuthenticationMiddleware) {
  const users = implement(userContract).$context<ApiContext>().use(authenticated);

  return {
    me: users.me.handler(async ({ context }) => ({
      user: toUserResponse(await userService.getProfile(context.auth.user)),
    })),
  };
}

import { ORPCError, os } from '@orpc/server';

import type { UserService } from '../../users/services/user.service.ts';
import type { TokenVerifier } from '../integrations/cognito/cognito-token-verifier.service.ts';
import type { ApiContext } from '../orpc/context.ts';
import { readBearerToken } from '../utils/bearer-token.util.ts';
import { UnauthorizedError } from '../utils/errors.ts';

export function createAuthenticationMiddleware(tokenVerifier: TokenVerifier, userService: UserService) {
  return os.$context<ApiContext>().middleware(async ({ context, next }) => {
    const token = readBearerToken(context.headers.get('authorization'));
    if (!token) {
      throw new ORPCError('UNAUTHORIZED');
    }
    let user;
    try {
      user = await userService.resolveFromIdentity(await tokenVerifier.verify(token));
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        throw new ORPCError('UNAUTHORIZED', { cause: error });
      }
      throw error;
    }
    return next({ context: { auth: { user } } });
  });
}

export type AuthenticationMiddleware = ReturnType<typeof createAuthenticationMiddleware>;

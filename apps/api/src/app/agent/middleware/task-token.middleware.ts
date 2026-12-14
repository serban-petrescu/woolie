import { ORPCError, os } from '@orpc/server';

import type { ApiContext } from '../../common/orpc/context.ts';
import { readBearerToken } from '../../common/utils/bearer-token.util.ts';
import { UnauthorizedError } from '../../common/utils/errors.ts';
import type { TaskTokenVerifier } from '../services/task-token.service.ts';

// The agent plane never accepts human tokens and the human plane never accepts task tokens.
export function createTaskTokenMiddleware(verifier: TaskTokenVerifier) {
  return os.$context<ApiContext>().middleware(async ({ context, next }) => {
    const token = readBearerToken(context.headers.get('authorization'));
    if (!token) {
      throw new ORPCError('UNAUTHORIZED');
    }
    try {
      return await next({ context: { task: await verifier.verify(token) } });
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        throw new ORPCError('UNAUTHORIZED', { cause: error });
      }
      throw error;
    }
  });
}

export type TaskTokenMiddleware = ReturnType<typeof createTaskTokenMiddleware>;

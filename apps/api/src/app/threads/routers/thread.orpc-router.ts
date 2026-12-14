import { implement } from '@orpc/server';
import { threadContract } from '@woolie/shared/api/threads/contracts/thread.contract';

import type { AuthenticationMiddleware } from '../../common/middleware/authentication.middleware.ts';
import type { ApiContext } from '../../common/orpc/context.ts';
import type { ThreadService } from '../services/thread.service.ts';
import { toMessageResponse, toThreadDetailResponse, toThreadResponse } from '../utils/thread-response.util.ts';

export function buildThreadOrpcRouter(threadService: ThreadService, authenticated: AuthenticationMiddleware) {
  const threads = implement(threadContract).$context<ApiContext>().use(authenticated);

  return {
    create: threads.create.handler(async ({ input, context }) =>
      toThreadDetailResponse(
        await threadService.create({
          ownerUserId: context.auth.user.id,
          spaceSlug: input.space,
          title: input.title,
          bodyText: input.message,
        }),
      ),
    ),
    list: threads.list.handler(async ({ context }) => ({
      threads: (await threadService.listForOwner(context.auth.user.id)).map(toThreadResponse),
    })),
    get: threads.get.handler(async ({ input, context }) =>
      toThreadDetailResponse(await threadService.show(input.threadId, context.auth.user.id)),
    ),
    reply: threads.reply.handler(async ({ input, context }) => ({
      message: toMessageResponse(
        await threadService.reply({
          threadId: input.threadId,
          authorUserId: context.auth.user.id,
          bodyText: input.message,
        }),
      ),
    })),
  };
}

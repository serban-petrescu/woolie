import { implement } from '@orpc/server';
import { threadContract } from '@woolie/shared/api/threads/contracts/thread.contract';

import type { AuthenticationMiddleware } from '../../common/middleware/authentication.middleware.ts';
import type { ApiContext } from '../../common/orpc/context.ts';
import type { ThreadService } from '../services/thread.service.ts';
import { toMessageResponse, toThreadDetailResponse, toThreadResponse } from '../utils/thread-response.util.ts';

// Only the CLI exists so far; each new client passes its own channel.
const CHANNEL = 'cli';

export function buildThreadOrpcRouter(threadService: ThreadService, authenticated: AuthenticationMiddleware) {
  const threads = implement(threadContract).$context<ApiContext>().use(authenticated);

  return {
    create: threads.create.handler(async ({ input, context }) =>
      toThreadDetailResponse(
        await threadService.create({
          authorUserId: context.auth.user.id,
          channel: CHANNEL,
          spaceSlug: input.space,
          title: input.title,
          bodyText: input.message,
        }),
      ),
    ),
    list: threads.list.handler(async () => ({
      threads: (await threadService.listRecent()).map(toThreadResponse),
    })),
    get: threads.get.handler(async ({ input }) => toThreadDetailResponse(await threadService.show(input.threadId))),
    reply: threads.reply.handler(async ({ input, context }) => ({
      message: toMessageResponse(
        await threadService.reply({
          threadId: input.threadId,
          authorUserId: context.auth.user.id,
          channel: CHANNEL,
          bodyText: input.message,
          approve: input.approve,
          reject: input.reject,
        }),
      ),
    })),
  };
}

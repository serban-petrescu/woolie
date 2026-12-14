import { oc } from '@orpc/contract';

import {
  createThreadRequestSchema,
  listThreadsResponseSchema,
  replyRequestSchema,
  replyResponseSchema,
  threadDetailResponseSchema,
  threadIdParamsSchema,
} from '../models/thread.model.ts';

export const threadContract = {
  create: oc
    .route({ method: 'POST', path: '/v1/threads', summary: 'Start a thread with a first message' })
    .input(createThreadRequestSchema)
    .output(threadDetailResponseSchema),
  list: oc
    .route({ method: 'GET', path: '/v1/threads', summary: 'List your threads, most recent first' })
    .output(listThreadsResponseSchema),
  get: oc
    .route({ method: 'GET', path: '/v1/threads/{threadId}', summary: 'A thread and its messages' })
    .input(threadIdParamsSchema)
    .output(threadDetailResponseSchema),
  reply: oc
    .route({ method: 'POST', path: '/v1/threads/{threadId}/messages', summary: 'Reply to a thread' })
    .input(replyRequestSchema)
    .output(replyResponseSchema),
};

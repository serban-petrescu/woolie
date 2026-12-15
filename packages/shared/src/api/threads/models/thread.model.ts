import { z } from 'zod';

import { AUTHOR_KINDS } from '../../../constants/thread.constant.ts';
import { lessonResponseSchema } from '../../lessons/models/lesson.model.ts';

const BODY_MAX_LENGTH = 64_000;
const TITLE_MAX_LENGTH = 200;

export const authorKindSchema = z.enum(AUTHOR_KINDS);

export const messageResponseSchema = z.object({
  id: z.string(),
  authorKind: authorKindSchema,
  authorUserId: z.string().nullable(),
  bodyText: z.string(),
  createdAt: z.iso.datetime(),
});

export const threadResponseSchema = z.object({
  id: z.string(),
  spaceId: z.string(),
  ownerUserId: z.string(),
  title: z.string(),
  // True while a turn is running; the thread accepts new messages either way.
  busy: z.boolean(),
  createdAt: z.iso.datetime(),
  lastActivityAt: z.iso.datetime(),
});

export const createThreadRequestSchema = z.object({
  space: z.string().min(1),
  title: z.string().max(TITLE_MAX_LENGTH).default(''),
  message: z.string().min(1).max(BODY_MAX_LENGTH),
});

export const threadIdParamsSchema = z.object({
  threadId: z.string().min(1),
});

export const replyRequestSchema = threadIdParamsSchema.extend({
  message: z.string().min(1).max(BODY_MAX_LENGTH),
  // Proposals on this thread the reply settles; the reply text is the reason.
  approve: z.array(z.string().min(1)).default([]),
  reject: z.array(z.string().min(1)).default([]),
});

export const threadDetailResponseSchema = z.object({
  thread: threadResponseSchema,
  messages: z.array(messageResponseSchema),
  // True when older messages exist beyond the newest ones returned.
  truncated: z.boolean(),
  // Every lesson proposed on this thread, in any status, with its exact text.
  proposals: z.array(lessonResponseSchema),
});

export const listThreadsResponseSchema = z.object({
  threads: z.array(threadResponseSchema),
});

export const replyResponseSchema = z.object({
  message: messageResponseSchema,
});

export type MessageResponse = z.infer<typeof messageResponseSchema>;
export type ThreadResponse = z.infer<typeof threadResponseSchema>;
export type ThreadDetailResponse = z.infer<typeof threadDetailResponseSchema>;

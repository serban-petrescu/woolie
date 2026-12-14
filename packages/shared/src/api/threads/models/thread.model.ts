import { z } from 'zod';

const BODY_MAX_LENGTH = 64_000;
const TITLE_MAX_LENGTH = 200;

export const messageRoleSchema = z.enum(['user', 'assistant', 'system', 'event']);

export const messageResponseSchema = z.object({
  id: z.string(),
  role: messageRoleSchema,
  authorUserId: z.string().nullable(),
  bodyText: z.string(),
  taskId: z.string().nullable(),
  createdAt: z.iso.datetime(),
});

export const threadResponseSchema = z.object({
  id: z.string(),
  spaceId: z.string(),
  title: z.string(),
  // True while a turn is running; the thread accepts new messages either way.
  busy: z.boolean(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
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
});

export const threadDetailResponseSchema = z.object({
  thread: threadResponseSchema,
  messages: z.array(messageResponseSchema),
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

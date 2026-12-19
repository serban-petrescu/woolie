import { z } from 'zod';

import { LEARNED_LESSON_STATUSES } from '../../../constants/lesson.constant.ts';
import { TASK_STATUSES } from '../../../constants/task.constant.ts';
import {
  lessonBodySchema,
  lessonDescriptionSchema,
  lessonKindSchema,
  lessonNameSchema,
  lessonResponseSchema,
  skillResponseSchema,
} from '../../lessons/models/lesson.model.ts';
import { messageResponseSchema, threadDetailResponseSchema } from '../../threads/models/thread.model.ts';

const BODY_MAX_LENGTH = 64_000;
const LOG_BATCH_MAX = 500;

export const exchangeGithubOidcRequestSchema = z.object({
  taskId: z.string().min(1),
  oidcToken: z.string().min(1),
});

export const exchangeGithubOidcResponseSchema = z.object({
  taskToken: z.string(),
});

export const modelTierSchema = z.object({
  provider: z.string(),
  model: z.string(),
  baseUrl: z.url(),
  apiKey: z.string(),
});

export const currentTaskResponseSchema = z.object({
  task: z.object({ id: z.string(), threadId: z.string() }),
  thread: z.object({ id: z.string(), title: z.string() }),
  batch: z.array(messageResponseSchema),
  owesReply: z.boolean(),
  session: z.object({ downloadUrl: z.url().nullable(), uploadUrl: z.url(), uploadKey: z.string() }),
  model: modelTierSchema,
  // Every active skill; the worker installs exactly these and nothing from the checkout.
  skills: z.array(skillResponseSchema),
  // Every active memory; the worker writes them as files and lists them by title in the system prompt.
  memories: z.array(skillResponseSchema),
  github: z.object({
    token: z.string(),
    repository: z.string(),
    // The App's bot identity, so the agent's commits are attributed to Woolie, not to a person.
    commitName: z.string(),
    commitEmail: z.string(),
  }),
});

export const agentReplyRequestSchema = z.object({
  message: z.string().min(1).max(BODY_MAX_LENGTH),
});

export const agentReplyResponseSchema = z.object({
  messageId: z.string(),
});

export const agentRepliesResponseSchema = z.object({
  count: z.number().int().nonnegative(),
});

export const agentLogsRequestSchema = z.object({
  events: z
    .array(
      z.object({
        timestamp: z.number().int().nonnegative(),
        kind: z.string().max(64),
        data: z.record(z.string(), z.unknown()),
      }),
    )
    .max(LOG_BATCH_MAX),
});

export const completeTaskRequestSchema = z.object({
  status: z.enum(['succeeded', 'failed']),
  sessionKey: z.string().optional(),
  error: z.string().max(2000).optional(),
});

export const proposeLessonRequestSchema = z.object({
  kind: lessonKindSchema,
  name: lessonNameSchema,
  description: lessonDescriptionSchema,
  body: lessonBodySchema,
  // The active learned lesson this proposal replaces, or a pending proposal of this thread it revises (the old
  // draft is withdrawn); omitted for a new lesson.
  replaces: z.string().optional(),
});

export const proposeLessonResponseSchema = z.object({
  lesson: lessonResponseSchema,
});

export const withdrawLessonParamsSchema = z.object({
  lessonId: z.string().min(1),
});

export const withdrawLessonResponseSchema = z.object({
  lesson: lessonResponseSchema,
});

export const listLessonsRequestSchema = z.object({
  status: z.enum(LEARNED_LESSON_STATUSES).optional(),
});

export const listLessonsResponseSchema = z.object({
  lessons: z.array(lessonResponseSchema),
});

export const agentThreadParamsSchema = z.object({
  threadId: z.string().min(1),
});

// What reflection reads about any thread in the household: its messages, its proposals, and every turn it ran.
export const agentThreadResponseSchema = threadDetailResponseSchema.extend({
  tasks: z.array(
    z.object({
      id: z.string(),
      status: z.enum(TASK_STATUSES),
      errorText: z.string().nullable(),
      hasSession: z.boolean(),
      createdAt: z.iso.datetime(),
      finishedAt: z.iso.datetime().nullable(),
    }),
  ),
});

export const agentSessionParamsSchema = z.object({
  taskId: z.string().min(1),
});

export const agentSessionResponseSchema = z.object({
  // Short-lived and read-only; the transcript is Pi's session JSONL for that one turn.
  downloadUrl: z.url(),
});

export const emptyResponseSchema = z.object({});

export type CurrentTaskResponse = z.infer<typeof currentTaskResponseSchema>;
export type CompleteTaskRequest = z.infer<typeof completeTaskRequestSchema>;
export type AgentLogsRequest = z.infer<typeof agentLogsRequestSchema>;
export type ProposeLessonRequest = z.infer<typeof proposeLessonRequestSchema>;

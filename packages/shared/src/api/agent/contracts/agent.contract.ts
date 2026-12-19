import { oc } from '@orpc/contract';

import {
  agentLogsRequestSchema,
  agentRepliesResponseSchema,
  agentReplyRequestSchema,
  agentReplyResponseSchema,
  agentSessionParamsSchema,
  agentSessionResponseSchema,
  agentThreadParamsSchema,
  agentThreadResponseSchema,
  completeTaskRequestSchema,
  currentTaskResponseSchema,
  emptyResponseSchema,
  exchangeGithubOidcRequestSchema,
  exchangeGithubOidcResponseSchema,
  listLessonsRequestSchema,
  listLessonsResponseSchema,
  proposeLessonRequestSchema,
  proposeLessonResponseSchema,
  withdrawLessonParamsSchema,
  withdrawLessonResponseSchema,
} from '../models/agent.model.ts';

// The agent plane: called by a running worker, authenticated by a task token scoped to one task.
export const agentContract = {
  exchangeGithubOidc: oc
    .route({
      method: 'POST',
      path: '/agent/v1/auth/github-oidc',
      summary: 'Trade a GitHub Actions identity for a task token',
    })
    .input(exchangeGithubOidcRequestSchema)
    .output(exchangeGithubOidcResponseSchema),
  currentTask: oc
    .route({
      method: 'GET',
      path: '/agent/v1/task',
      summary: 'The task this token runs, with everything needed to run it',
    })
    .output(currentTaskResponseSchema),
  reply: oc
    .route({ method: 'POST', path: '/agent/v1/task/replies', summary: "Post the agent's reply to the task's thread" })
    .input(agentReplyRequestSchema)
    .output(agentReplyResponseSchema),
  replies: oc
    .route({ method: 'GET', path: '/agent/v1/task/replies', summary: 'How many replies this task has posted' })
    .output(agentRepliesResponseSchema),
  logs: oc
    .route({ method: 'POST', path: '/agent/v1/task/logs', summary: "Append agent events to the task's log" })
    .input(agentLogsRequestSchema)
    .output(emptyResponseSchema),
  proposeLesson: oc
    .route({
      method: 'POST',
      path: '/agent/v1/lessons',
      summary: 'Propose a skill or memory; it takes effect only if a human approves it',
    })
    .input(proposeLessonRequestSchema)
    .output(proposeLessonResponseSchema),
  withdrawLesson: oc
    .route({
      method: 'POST',
      path: '/agent/v1/lessons/{lessonId}/withdraw',
      summary: "Withdraw a pending proposal of this task's thread; it is kept, marked withdrawn",
    })
    .input(withdrawLessonParamsSchema)
    .output(withdrawLessonResponseSchema),
  listLessons: oc
    .route({ method: 'GET', path: '/agent/v1/lessons', summary: 'Learned lessons, including rejected ones' })
    .input(listLessonsRequestSchema)
    .output(listLessonsResponseSchema),
  // Reads span the household: every member sees every thread, and so does the agent working for them.
  thread: oc
    .route({ method: 'GET', path: '/agent/v1/threads/{threadId}', summary: 'Any thread with its turns' })
    .input(agentThreadParamsSchema)
    .output(agentThreadResponseSchema),
  session: oc
    .route({
      method: 'GET',
      path: '/agent/v1/tasks/{taskId}/session',
      summary: 'A read-only link to the transcript a finished turn saved',
    })
    .input(agentSessionParamsSchema)
    .output(agentSessionResponseSchema),
  complete: oc
    .route({ method: 'POST', path: '/agent/v1/task/complete', summary: 'Finish the task and release its thread' })
    .input(completeTaskRequestSchema)
    .output(emptyResponseSchema),
};

export type AgentContract = typeof agentContract;

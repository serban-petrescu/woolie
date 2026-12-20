import { implement } from '@orpc/server';
import { agentContract } from '@woolie/shared/api/agent/contracts/agent.contract';

import type { ApiContext } from '../../common/orpc/context.ts';
import { toInstallableLesson, toLessonResponse } from '../../lessons/utils/lesson-response.util.ts';
import { toMessageResponse, toThreadDetailResponse } from '../../threads/utils/thread-response.util.ts';
import type { TaskTokenMiddleware } from '../middleware/task-token.middleware.ts';
import type { AgentService } from '../services/agent.service.ts';

export function buildAgentOrpcRouter(agentService: AgentService, taskAuthenticated: TaskTokenMiddleware) {
  const agent = implement(agentContract).$context<ApiContext>();
  const authed = agent.use(taskAuthenticated);

  return {
    exchangeGithubOidc: agent.exchangeGithubOidc.handler(async ({ input }) => ({
      taskToken: await agentService.exchangeGithubOidc(input.taskId, input.oidcToken),
    })),
    currentTask: authed.currentTask.handler(async ({ context }) => {
      const current = await agentService.currentTask(context.task);
      return {
        task: { id: current.task.id, threadId: current.task.threadId },
        thread: { id: current.thread.id, title: current.thread.title },
        batch: current.batch.map(toMessageResponse),
        owesReply: current.owesReply,
        session: {
          downloadUrl: current.session.downloadUrl ?? null,
          uploadUrl: current.session.uploadUrl,
          uploadKey: current.session.uploadKey,
        },
        model: current.model,
        skills: current.skills.map(toInstallableLesson),
        memories: current.memories.map(toInstallableLesson),
        github: current.github,
      };
    }),
    reply: authed.reply.handler(async ({ input, context }) => ({
      messageId: await agentService.reply(context.task, input.message),
    })),
    replies: authed.replies.handler(async ({ context }) => ({ count: await agentService.replyCount(context.task) })),
    logs: authed.logs.handler(async ({ input, context }) => {
      await agentService.writeLogs(context.task, input.events);
      return {};
    }),
    proposeLesson: authed.proposeLesson.handler(async ({ input, context }) => ({
      lesson: toLessonResponse(await agentService.proposeLesson(context.task, input)),
    })),
    withdrawLesson: authed.withdrawLesson.handler(async ({ input, context }) => ({
      lesson: toLessonResponse(await agentService.withdrawLesson(context.task, input.lessonId)),
    })),
    listLessons: authed.listLessons.handler(async ({ input }) => ({
      lessons: (await agentService.listLearnedLessons(input.status)).map(toLessonResponse),
    })),
    thread: authed.thread.handler(async ({ input }) => {
      const detail = await agentService.readThread(input.threadId);
      return {
        ...toThreadDetailResponse(detail),
        tasks: detail.tasks.map((task) => ({
          id: task.id,
          status: task.status,
          errorText: task.errorText,
          hasSession: task.sessionKey !== null,
          createdAt: task.createdAt.toISOString(),
          finishedAt: task.finishedAt?.toISOString() ?? null,
        })),
      };
    }),
    session: authed.session.handler(async ({ input }) => ({
      downloadUrl: await agentService.sessionUrl(input.taskId),
    })),
    complete: authed.complete.handler(async ({ input, context }) => {
      await agentService.complete(context.task, input);
      return {};
    }),
  };
}

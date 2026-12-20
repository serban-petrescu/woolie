import type { ProposeLessonRequest } from '@woolie/shared/api/agent/models/agent.model';
import { SECRET_NAMES } from '@woolie/shared/constants/secret.constant';
import { newId } from '@woolie/shared/utils/id.util';

import { AGENT_INSTALLATION_PERMISSIONS } from '../../common/constants/github.constant.ts';
import type { AgentLogSink } from '../../common/integrations/aws/agent-log.service.ts';
import type { SecretReader } from '../../common/integrations/aws/secret-config.service.ts';
import type { SessionStore } from '../../common/integrations/aws/session-store.service.ts';
import type { GithubAppPort } from '../../common/integrations/github/github-app.service.ts';
import type { GithubOidcVerifier } from '../../common/integrations/github/github-oidc-verifier.service.ts';
import { modelGatewaySecretSchema } from '../../common/models/secret-config.model.ts';
import { InvalidArgumentsError, NotFoundError, UnauthorizedError } from '../../common/utils/errors.ts';
import type { Lesson, LessonStatus } from '../../lessons/models/lesson.model.ts';
import type { LessonService } from '../../lessons/services/lesson.service.ts';
import type { Task } from '../../tasks/models/task.model.ts';
import type { MailboxUnitOfWork } from '../../threads/models/mailbox-unit-of-work.model.ts';
import type { ThreadReader, ThreadWithMessages } from '../../threads/models/thread-view.model.ts';
import type { MailboxService } from '../../threads/services/mailbox.service.ts';
import { owesReply } from '../../threads/utils/reply-obligation.util.ts';
import type { AgentLogEvent } from '../models/agent-log.model.ts';
import type { AgentTaskContext } from '../models/agent-task.model.ts';
import type { TaskTokenClaims } from '../models/task-token.model.ts';
import { sessionKeyFor } from '../utils/session-key.util.ts';
import type { TaskTokenService } from './task-token.service.ts';

const MODEL_PROVIDER = 'gateway';

export interface AgentServiceDependencies {
  unitOfWork: MailboxUnitOfWork;
  mailbox: MailboxService;
  tokens: TaskTokenService;
  oidc: GithubOidcVerifier;
  github: GithubAppPort;
  sessions: SessionStore;
  logs: AgentLogSink;
  secrets: SecretReader;
  lessons: LessonService;
  threads: ThreadReader;
  // The OIDC audience GitHub must have minted the token for: this API's own URL.
  oidcAudience: string;
  now?: () => Date;
}

export class AgentService {
  private readonly deps: AgentServiceDependencies;
  private readonly now: () => Date;

  constructor(deps: AgentServiceDependencies) {
    this.deps = deps;
    this.now = deps.now ?? (() => new Date());
  }

  // A run proves it is the exact GitHub Actions run dispatched for this task, once.
  async exchangeGithubOidc(taskId: string, oidcToken: string): Promise<string> {
    const claims = await this.deps.oidc.verify(oidcToken, this.deps.oidcAudience);
    const worker = await this.deps.github.worker();
    const expectedWorkflow = `${worker.owner}/${worker.repository}/.github/workflows/${worker.workflow}@`;
    // The ref matters as much as the path: another branch's copy of the workflow is different code.
    const fromWorkerWorkflow =
      claims.repository_id === worker.repositoryId &&
      claims.workflow_ref === `${expectedWorkflow}refs/heads/${worker.ref}` &&
      claims.ref === `refs/heads/${worker.ref}`;
    if (!fromWorkerWorkflow) {
      throw new UnauthorizedError('the token does not come from the worker workflow on its configured branch');
    }
    return this.deps.unitOfWork.run(async ({ tasks, threads }) => {
      const task = await tasks.findById(taskId);
      if (!task || task.providerRunId !== claims.run_id) {
        throw new UnauthorizedError('the run was not dispatched for this task');
      }
      if (!(await tasks.claimStart(task.id, this.now()))) {
        throw new UnauthorizedError('the task was already started');
      }
      const thread = await threads.findById(task.threadId);
      if (!thread) {
        throw new NotFoundError(`thread ${task.threadId} does not exist`);
      }
      return this.deps.tokens.issue({ taskId: task.id, threadId: thread.id, ownerUserId: thread.ownerUserId });
    });
  }

  async currentTask(claims: TaskTokenClaims): Promise<AgentTaskContext> {
    const { task, thread, batch, previousSessionKey } = await this.deps.unitOfWork.run(
      async ({ tasks, threads, messages }) => {
        const found = await tasks.findById(claims.taskId);
        const foundThread = await threads.findById(claims.threadId);
        if (!found || !foundThread) {
          throw new NotFoundError(`task ${claims.taskId} does not exist`);
        }
        return {
          task: found,
          thread: foundThread,
          batch: await messages.listClaimedBy(found.id),
          previousSessionKey: await tasks.findLatestSessionKey(foundThread.id),
        };
      },
    );
    const [session, gateway, worker, githubToken, skills, memories] = await Promise.all([
      this.deps.sessions.urlsFor(thread.id, task.id, previousSessionKey),
      this.deps.secrets.read(SECRET_NAMES.modelGateway, modelGatewaySecretSchema),
      this.deps.github.worker(),
      this.deps.github.installationToken(AGENT_INSTALLATION_PERMISSIONS),
      this.deps.lessons.active('skill'),
      this.deps.lessons.active('memory'),
    ]);
    return {
      task,
      thread,
      batch,
      owesReply: owesReply(batch),
      session,
      model: { provider: MODEL_PROVIDER, model: gateway.smartModel, baseUrl: gateway.baseUrl, apiKey: gateway.apiKey },
      skills,
      memories,
      github: {
        token: githubToken.token,
        repository: `${worker.owner}/${worker.repository}`,
        commitName: `${worker.bot.slug}[bot]`,
        commitEmail: `${worker.bot.botUserId}+${worker.bot.slug}[bot]@users.noreply.github.com`,
      },
    };
  }

  async reply(claims: TaskTokenClaims, bodyText: string): Promise<string> {
    return this.deps.unitOfWork.run(async ({ messages, threads }) => {
      const message = await messages.insert({
        id: newId('message'),
        threadId: claims.threadId,
        authorKind: 'agent',
        authorTaskId: claims.taskId,
        bodyText,
      });
      await threads.recordActivity(claims.threadId, this.now());
      return message.id;
    });
  }

  replyCount(claims: TaskTokenClaims): Promise<number> {
    return this.deps.unitOfWork.run(({ messages }) => messages.countAuthoredBy(claims.taskId));
  }

  // A turn may only propose; the lesson takes effect when a human approves it on this thread. Replacing a pending
  // proposal of this thread revises it and withdraws the old draft.
  proposeLesson(claims: TaskTokenClaims, request: ProposeLessonRequest): Promise<Lesson> {
    return this.deps.lessons.propose({
      taskId: claims.taskId,
      threadId: claims.threadId,
      kind: request.kind,
      name: request.name,
      description: request.description,
      bodyText: request.body,
      replaces: request.replaces,
    });
  }

  // Withdrawing only takes a draft out of the human's queue; it can never make a lesson take effect.
  withdrawLesson(claims: TaskTokenClaims, lessonId: string): Promise<Lesson> {
    return this.deps.lessons.withdraw({ taskId: claims.taskId, threadId: claims.threadId, lessonId });
  }

  listLearnedLessons(status?: LessonStatus): Promise<Lesson[]> {
    return this.deps.lessons.listLearned(status);
  }

  // Any thread in the household, not only this task's: reflection reads the work it learns from.
  async readThread(threadId: string): Promise<ThreadWithMessages & { tasks: Task[] }> {
    const detail = await this.deps.threads.show(threadId);
    const tasks = await this.deps.unitOfWork.run(({ tasks: repository }) => repository.listByThread(threadId));
    return { ...detail, tasks };
  }

  // Only a session a turn recorded is reachable, so the URL can never point outside the session prefix.
  async sessionUrl(taskId: string): Promise<string> {
    const task = await this.deps.unitOfWork.run(({ tasks }) => tasks.findById(taskId));
    if (!task?.sessionKey) {
      throw new NotFoundError(`task ${taskId} has no saved session`);
    }
    return this.deps.sessions.downloadUrlFor(task.sessionKey);
  }

  writeLogs(claims: TaskTokenClaims, events: readonly AgentLogEvent[]): Promise<void> {
    return this.deps.logs.write(claims.taskId, events);
  }

  async complete(
    claims: TaskTokenClaims,
    completion: { status: 'succeeded' | 'failed'; sessionKey?: string | undefined; error?: string | undefined },
  ): Promise<void> {
    if (completion.sessionKey) {
      const sessionKey = sessionKeyFor(claims.threadId, claims.taskId);
      if (completion.sessionKey !== sessionKey) {
        throw new InvalidArgumentsError('the session key does not belong to this task');
      }
      await this.deps.unitOfWork.run(({ tasks }) => tasks.recordSession(claims.taskId, sessionKey));
    }
    await this.deps.mailbox.complete({ taskId: claims.taskId, status: completion.status, errorText: completion.error });
  }
}

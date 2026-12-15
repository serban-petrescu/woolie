import { newId } from '@woolie/shared/utils/id.util';

import { toLoggableError } from '../../common/utils/error-log.util.ts';
import { getAppLogger } from '../../common/utils/logger.util.ts';
import type { TaskDispatcher } from '../../tasks/models/task-dispatcher.model.ts';
import type { Task } from '../../tasks/models/task.model.ts';
import { ABANDONED_TASK_ERROR, DISPATCH_FAILED_ERROR, FAILED_TURN_NOTICE } from '../constants/mailbox.constant.ts';
import type { MailboxRepositories, MailboxUnitOfWork } from '../models/mailbox-unit-of-work.model.ts';
import type { CompletionOutcome, StepOutcome, TaskCompletion } from '../models/mailbox.model.ts';
import { isTaskAbandoned } from '../utils/abandoned-task.util.ts';

const logger = getAppLogger('mailbox');

type TurnRepositories = Omit<MailboxRepositories, 'lessons'>;

// One mailbox per thread. `step` is the only place a turn starts: it claims every pending message
// into a new task when the thread is idle, then dispatches the runtime after the claim commits.
export class MailboxService {
  private readonly unitOfWork: MailboxUnitOfWork;
  private readonly dispatcher: TaskDispatcher;
  private readonly now: () => Date;

  constructor(unitOfWork: MailboxUnitOfWork, dispatcher: TaskDispatcher, now: () => Date = () => new Date()) {
    this.unitOfWork = unitOfWork;
    this.dispatcher = dispatcher;
    this.now = now;
  }

  async step(threadId: string): Promise<StepOutcome> {
    const { outcome, recoveredTaskId } = await this.claimNextTurn(threadId);
    if (recoveredTaskId) {
      logger.warn('released a thread from an abandoned task', { taskId: recoveredTaskId, threadId });
    }
    if (outcome.kind === 'started') {
      await this.dispatch(outcome.task);
    }
    return outcome;
  }

  async complete(completion: TaskCompletion): Promise<CompletionOutcome> {
    const outcome = await this.unitOfWork.run(async ({ threads, messages, tasks }): Promise<CompletionOutcome> => {
      const task = await tasks.findById(completion.taskId);
      if (!task) {
        return { kind: 'not_found' };
      }
      // Fenced on the active task: a late or duplicate completion from a superseded worker changes nothing.
      if (!(await threads.releaseActiveTask(task.threadId, task.id))) {
        return { kind: 'stale' };
      }
      await this.finish({ threads, messages, tasks }, task, completion);
      return { kind: 'completed', threadId: task.threadId };
    });

    if (outcome.kind === 'completed') {
      // Messages that arrived during the turn start the next one immediately.
      await this.step(outcome.threadId);
    }
    return outcome;
  }

  // Recovery is reported beside the outcome so it can be logged after the transaction commits.
  private claimNextTurn(threadId: string): Promise<{ outcome: StepOutcome; recoveredTaskId?: string | undefined }> {
    return this.unitOfWork.run(async ({ threads, messages, tasks }) => {
      const thread = await threads.findByIdForUpdate(threadId);
      if (!thread) {
        return { outcome: { kind: 'not_found' } };
      }
      let recoveredTaskId: string | undefined;
      if (thread.activeTaskId) {
        if (!(await this.recoverAbandoned({ threads, messages, tasks }, thread.activeTaskId))) {
          return { outcome: { kind: 'busy', activeTaskId: thread.activeTaskId } };
        }
        recoveredTaskId = thread.activeTaskId;
      }
      const batch = await messages.listPending(threadId);
      if (batch.length === 0) {
        return { outcome: { kind: 'idle' }, recoveredTaskId };
      }
      const task = await tasks.insert({ id: newId('task'), threadId });
      await messages.claimForTask(
        batch.map((message) => message.id),
        task.id,
      );
      await threads.setActiveTask(threadId, task.id);
      return { outcome: { kind: 'started', task, batch }, recoveredTaskId };
    });
  }

  // A worker that dies before completing would hold the thread forever. Once the active task is older
  // than any worker can run, fail it in the claiming transaction so the new message starts a fresh turn.
  // A late completion from that worker is then rejected as stale by the fenced release.
  private async recoverAbandoned(repositories: TurnRepositories, activeTaskId: string): Promise<boolean> {
    const task = await repositories.tasks.findById(activeTaskId);
    if (!task || !isTaskAbandoned(task, this.now())) {
      return false;
    }
    if (!(await repositories.threads.releaseActiveTask(task.threadId, task.id))) {
      return false;
    }
    await this.finish(repositories, task, { taskId: task.id, status: 'failed', errorText: ABANDONED_TASK_ERROR });
    return true;
  }

  // Assumes the caller already released the thread from `task`.
  private async finish(
    { threads, messages, tasks }: TurnRepositories,
    task: Task,
    completion: TaskCompletion,
  ): Promise<void> {
    const finishedAt = this.now();
    await tasks.finish(task.id, completion.status, finishedAt, completion.errorText);
    await threads.recordActivity(task.threadId, finishedAt);
    if (completion.status === 'failed') {
      // Born claimed by the failed task, so the notice informs the human without waking the thread again.
      await messages.insert({
        id: newId('message'),
        threadId: task.threadId,
        authorKind: 'system',
        bodyText: FAILED_TURN_NOTICE,
        claimedByTaskId: task.id,
      });
    }
  }

  private async dispatch(task: Task): Promise<void> {
    try {
      await this.dispatcher.dispatch(task);
    } catch (error) {
      logger.error('task dispatch failed', {
        taskId: task.id,
        threadId: task.threadId,
        error: toLoggableError(error),
      });
      await this.complete({ taskId: task.id, status: 'failed', errorText: DISPATCH_FAILED_ERROR });
    }
  }
}

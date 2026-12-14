import { newId } from '@woolie/shared/utils/id.util';

import { getAppLogger } from '../../common/utils/logger.util.ts';
import type { TaskDispatcher } from '../../tasks/models/task-dispatcher.model.ts';
import type { Task } from '../../tasks/models/task.model.ts';
import { DISPATCH_FAILED_ERROR, FAILED_TURN_NOTICE } from '../constants/mailbox.constant.ts';
import type { MailboxUnitOfWork } from '../models/mailbox-unit-of-work.model.ts';
import type { CompletionOutcome, StepOutcome, TaskCompletion } from '../models/mailbox.model.ts';

const logger = getAppLogger('mailbox');

// One mailbox per thread. `step` is the only place a turn starts: it claims every due message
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
    const outcome = await this.claimNextTurn(threadId);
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
      const finishedAt = this.now();
      await tasks.finish(task.id, completion.status, finishedAt, completion.errorText);
      await messages.acknowledgeTask(task.id, finishedAt);
      if (completion.status === 'failed') {
        await messages.insert({
          id: newId('message'),
          threadId: task.threadId,
          role: 'system',
          bodyText: FAILED_TURN_NOTICE,
          taskId: task.id,
          ackedAt: finishedAt,
        });
      }
      return { kind: 'completed', threadId: task.threadId };
    });

    if (outcome.kind === 'completed') {
      // Messages that arrived during the turn start the next one immediately. A failed turn has
      // already acknowledged its batch, so this never re-dispatches the messages that just failed.
      await this.step(outcome.threadId);
    }
    return outcome;
  }

  private claimNextTurn(threadId: string): Promise<StepOutcome> {
    return this.unitOfWork.run(async ({ threads, messages, tasks }): Promise<StepOutcome> => {
      const thread = await threads.findByIdForUpdate(threadId);
      if (!thread) {
        return { kind: 'not_found' };
      }
      if (thread.activeTaskId) {
        return { kind: 'busy', activeTaskId: thread.activeTaskId };
      }
      const batch = await messages.listPending(threadId, this.now());
      if (batch.length === 0) {
        return { kind: 'idle' };
      }
      const task = await tasks.insert({
        id: newId('task'),
        threadId,
        spaceId: thread.spaceId,
        runtime: 'github_actions',
      });
      await messages.claimForTask(
        batch.map((message) => message.id),
        task.id,
      );
      await threads.setActiveTask(threadId, task.id);
      return { kind: 'started', task, batch };
    });
  }

  private async dispatch(task: Task): Promise<void> {
    try {
      const { providerRunRef } = await this.dispatcher.dispatch(task);
      await this.unitOfWork.run(({ tasks }) => tasks.setProviderRunRef(task.id, providerRunRef));
    } catch (error) {
      logger.error('task dispatch failed', {
        taskId: task.id,
        threadId: task.threadId,
        errorName: error instanceof Error ? error.name : 'unknown',
      });
      await this.complete({ taskId: task.id, status: 'failed', errorText: DISPATCH_FAILED_ERROR });
    }
  }
}

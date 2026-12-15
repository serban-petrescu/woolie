import { newId, newRootThreadId } from '@woolie/shared/utils/id.util';

import { NotFoundError } from '../../common/utils/errors.ts';
import type { LessonService } from '../../lessons/services/lesson.service.ts';
import type { SpaceService } from '../../spaces/services/space.service.ts';
import { THREAD_LIST_LIMIT, THREAD_MESSAGES_LIMIT } from '../constants/thread.constant.ts';
import type { MailboxUnitOfWork } from '../models/mailbox-unit-of-work.model.ts';
import type { Message } from '../models/message.model.ts';
import type { NewThreadRequest, ReplyRequest, ThreadReader, ThreadWithMessages } from '../models/thread-view.model.ts';
import type { Thread } from '../models/thread.model.ts';
import type { MailboxService } from './mailbox.service.ts';

export interface ThreadServiceDependencies {
  unitOfWork: MailboxUnitOfWork;
  mailbox: MailboxService;
  spaces: SpaceService;
  lessons: LessonService;
  now?: () => Date;
}

// Every household member sees every thread and may write to it; the creator owns it and is accountable for it.
export class ThreadService implements ThreadReader {
  private readonly deps: ThreadServiceDependencies;
  private readonly now: () => Date;

  constructor(deps: ThreadServiceDependencies) {
    this.deps = deps;
    this.now = deps.now ?? (() => new Date());
  }

  async create(request: NewThreadRequest): Promise<ThreadWithMessages> {
    const space = await this.deps.spaces.getBySlug(request.spaceSlug);
    const created = await this.deps.unitOfWork.run(async ({ threads, messages }) => {
      const thread = await threads.insert({
        id: newRootThreadId(),
        spaceId: space.id,
        ownerUserId: request.authorUserId,
        originChannel: request.channel,
        title: request.title,
      });
      const message = await messages.insert({
        id: newId('message'),
        threadId: thread.id,
        authorKind: 'human',
        authorUserId: request.authorUserId,
        sourceChannel: request.channel,
        bodyText: request.bodyText,
      });
      return { thread, messages: [message], truncated: false, proposals: [] };
    });
    await this.deps.mailbox.step(created.thread.id);
    return created;
  }

  // The reply and every decision it carries commit together: a lesson is never settled without its reason.
  async reply(request: ReplyRequest): Promise<Message> {
    await this.get(request.threadId);
    const message = await this.deps.unitOfWork.run(async ({ threads, messages, lessons }) => {
      const inserted = await messages.insert({
        id: newId('message'),
        threadId: request.threadId,
        authorKind: 'human',
        authorUserId: request.authorUserId,
        sourceChannel: request.channel,
        bodyText: request.bodyText,
      });
      const decidedAt = this.now();
      await this.deps.lessons.settle(
        lessons,
        request.threadId,
        { approve: request.approve, reject: request.reject },
        { decidedByUserId: request.authorUserId, decidedAt, resolutionMessageId: inserted.id },
      );
      await threads.recordActivity(request.threadId, decidedAt);
      return inserted;
    });
    await this.deps.mailbox.step(request.threadId);
    return message;
  }

  listRecent(): Promise<Thread[]> {
    return this.deps.unitOfWork.run(({ threads }) => threads.listRecent(THREAD_LIST_LIMIT));
  }

  async show(threadId: string): Promise<ThreadWithMessages> {
    const thread = await this.get(threadId);
    return this.deps.unitOfWork.run(async ({ messages, lessons }) => ({
      thread,
      messages: await messages.listLatestByThread(threadId, THREAD_MESSAGES_LIMIT),
      truncated: (await messages.countByThread(threadId)) > THREAD_MESSAGES_LIMIT,
      proposals: await lessons.listProposedOnThread(threadId),
    }));
  }

  private async get(threadId: string): Promise<Thread> {
    const thread = await this.deps.unitOfWork.run(({ threads }) => threads.findById(threadId));
    if (!thread) {
      throw new NotFoundError(`thread ${threadId} does not exist`);
    }
    return thread;
  }
}

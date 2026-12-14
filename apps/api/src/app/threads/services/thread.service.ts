import { newId, newRootThreadId } from '@woolie/shared/utils/id.util';

import { NotFoundError } from '../../common/utils/errors.ts';
import type { SpaceService } from '../../spaces/services/space.service.ts';
import { THREAD_LIST_LIMIT, THREAD_MESSAGES_LIMIT } from '../constants/thread.constant.ts';
import type { MailboxUnitOfWork } from '../models/mailbox-unit-of-work.model.ts';
import type { Message } from '../models/message.model.ts';
import type { NewThreadRequest, ReplyRequest, ThreadWithMessages } from '../models/thread-view.model.ts';
import type { Thread } from '../models/thread.model.ts';
import type { MailboxService } from './mailbox.service.ts';

// Every household member sees every thread and may write to it; the creator owns it and is accountable for it.
export class ThreadService {
  private readonly unitOfWork: MailboxUnitOfWork;
  private readonly mailbox: MailboxService;
  private readonly spaces: SpaceService;
  private readonly now: () => Date;

  constructor(
    unitOfWork: MailboxUnitOfWork,
    mailbox: MailboxService,
    spaces: SpaceService,
    now: () => Date = () => new Date(),
  ) {
    this.unitOfWork = unitOfWork;
    this.mailbox = mailbox;
    this.spaces = spaces;
    this.now = now;
  }

  async create(request: NewThreadRequest): Promise<ThreadWithMessages> {
    const space = await this.spaces.getBySlug(request.spaceSlug);
    const created = await this.unitOfWork.run(async ({ threads, messages }) => {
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
      return { thread, messages: [message] };
    });
    await this.mailbox.step(created.thread.id);
    return created;
  }

  async reply(request: ReplyRequest): Promise<Message> {
    await this.get(request.threadId);
    const message = await this.unitOfWork.run(async ({ threads, messages }) => {
      const inserted = await messages.insert({
        id: newId('message'),
        threadId: request.threadId,
        authorKind: 'human',
        authorUserId: request.authorUserId,
        sourceChannel: request.channel,
        bodyText: request.bodyText,
      });
      await threads.recordActivity(request.threadId, this.now());
      return inserted;
    });
    await this.mailbox.step(request.threadId);
    return message;
  }

  listRecent(): Promise<Thread[]> {
    return this.unitOfWork.run(({ threads }) => threads.listRecent(THREAD_LIST_LIMIT));
  }

  async show(threadId: string): Promise<ThreadWithMessages> {
    const thread = await this.get(threadId);
    const messages = await this.unitOfWork.run(({ messages: repository }) =>
      repository.listByThread(threadId, THREAD_MESSAGES_LIMIT),
    );
    return { thread, messages };
  }

  private async get(threadId: string): Promise<Thread> {
    const thread = await this.unitOfWork.run(({ threads }) => threads.findById(threadId));
    if (!thread) {
      throw new NotFoundError(`thread ${threadId} does not exist`);
    }
    return thread;
  }
}

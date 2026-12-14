import { newId, newRootThreadId } from '@woolie/shared/utils/id.util';

import { NotFoundError } from '../../common/utils/errors.ts';
import type { SpaceService } from '../../spaces/services/space.service.ts';
import { THREAD_LIST_LIMIT, THREAD_MESSAGES_LIMIT } from '../constants/thread.constant.ts';
import type { MailboxUnitOfWork } from '../models/mailbox-unit-of-work.model.ts';
import type { Message } from '../models/message.model.ts';
import type { NewThreadRequest, ReplyRequest, ThreadWithMessages } from '../models/thread-view.model.ts';
import type { Thread } from '../models/thread.model.ts';
import type { MailboxService } from './mailbox.service.ts';

export class ThreadService {
  private readonly unitOfWork: MailboxUnitOfWork;
  private readonly mailbox: MailboxService;
  private readonly spaces: SpaceService;

  constructor(unitOfWork: MailboxUnitOfWork, mailbox: MailboxService, spaces: SpaceService) {
    this.unitOfWork = unitOfWork;
    this.mailbox = mailbox;
    this.spaces = spaces;
  }

  async create(request: NewThreadRequest): Promise<ThreadWithMessages> {
    const space = await this.spaces.getBySlug(request.spaceSlug);
    const created = await this.unitOfWork.run(async ({ threads, messages }) => {
      const thread = await threads.insert({
        id: newRootThreadId(),
        spaceId: space.id,
        ownerUserId: request.ownerUserId,
        title: request.title,
      });
      const message = await messages.insert({
        id: newId('message'),
        threadId: thread.id,
        role: 'user',
        authorUserId: request.ownerUserId,
        bodyText: request.bodyText,
      });
      return { thread, messages: [message] };
    });
    await this.mailbox.step(created.thread.id);
    return created;
  }

  async reply(request: ReplyRequest): Promise<Message> {
    await this.getOwned(request.threadId, request.authorUserId);
    const message = await this.unitOfWork.run(async ({ threads, messages }) => {
      const inserted = await messages.insert({
        id: newId('message'),
        threadId: request.threadId,
        role: 'user',
        authorUserId: request.authorUserId,
        bodyText: request.bodyText,
      });
      await threads.touch(request.threadId);
      return inserted;
    });
    await this.mailbox.step(request.threadId);
    return message;
  }

  listForOwner(ownerUserId: string): Promise<Thread[]> {
    return this.unitOfWork.run(({ threads }) => threads.listByOwner(ownerUserId, THREAD_LIST_LIMIT));
  }

  async show(threadId: string, ownerUserId: string): Promise<ThreadWithMessages> {
    const thread = await this.getOwned(threadId, ownerUserId);
    const messages = await this.unitOfWork.run(({ messages: repository }) =>
      repository.listByThread(threadId, THREAD_MESSAGES_LIMIT),
    );
    return { thread, messages };
  }

  // A thread someone else owns is reported as missing so its existence is not disclosed.
  private async getOwned(threadId: string, ownerUserId: string): Promise<Thread> {
    const thread = await this.unitOfWork.run(({ threads }) => threads.findById(threadId));
    if (thread?.ownerUserId !== ownerUserId) {
      throw new NotFoundError(`thread ${threadId} does not exist`);
    }
    return thread;
  }
}

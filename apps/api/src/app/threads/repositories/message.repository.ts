import { and, asc, count, desc, eq, inArray, isNull, ne } from 'drizzle-orm';

import type { DatabaseExecutor } from '../../common/models/database.model.ts';
import { messagesTable } from '../entities/message.entity.ts';
import type { MessageRepositoryPort } from '../models/message-repository.model.ts';
import type { Message, NewMessage } from '../models/message.model.ts';

export class MessageRepository implements MessageRepositoryPort {
  private readonly db: DatabaseExecutor;

  constructor(db: DatabaseExecutor) {
    this.db = db;
  }

  async insert(message: NewMessage): Promise<Message> {
    const [row] = await this.db.insert(messagesTable).values(message).returning();
    if (!row) {
      throw new Error('message insert returned no row');
    }
    return row;
  }

  // The newest messages, oldest first: the end of a long thread is where its corrections usually are.
  async listLatestByThread(threadId: string, limit: number): Promise<Message[]> {
    const newestFirst = await this.db
      .select()
      .from(messagesTable)
      .where(eq(messagesTable.threadId, threadId))
      .orderBy(desc(messagesTable.createdAt), desc(messagesTable.id))
      .limit(limit);
    return newestFirst.reverse();
  }

  async countByThread(threadId: string): Promise<number> {
    const [row] = await this.db
      .select({ total: count() })
      .from(messagesTable)
      .where(eq(messagesTable.threadId, threadId));
    return row?.total ?? 0;
  }

  listPending(threadId: string): Promise<Message[]> {
    return this.db
      .select()
      .from(messagesTable)
      .where(
        and(
          eq(messagesTable.threadId, threadId),
          isNull(messagesTable.claimedByTaskId),
          ne(messagesTable.authorKind, 'agent'),
        ),
      )
      .orderBy(asc(messagesTable.createdAt), asc(messagesTable.id));
  }

  async claimForTask(messageIds: readonly string[], taskId: string): Promise<void> {
    if (messageIds.length === 0) {
      return;
    }
    await this.db
      .update(messagesTable)
      .set({ claimedByTaskId: taskId })
      .where(inArray(messagesTable.id, [...messageIds]));
  }

  listClaimedBy(taskId: string): Promise<Message[]> {
    return this.db
      .select()
      .from(messagesTable)
      .where(eq(messagesTable.claimedByTaskId, taskId))
      .orderBy(asc(messagesTable.createdAt), asc(messagesTable.id));
  }

  async countAuthoredBy(taskId: string): Promise<number> {
    const [row] = await this.db
      .select({ total: count() })
      .from(messagesTable)
      .where(eq(messagesTable.authorTaskId, taskId));
    return row?.total ?? 0;
  }
}

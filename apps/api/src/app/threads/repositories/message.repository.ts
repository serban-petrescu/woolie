import { and, asc, count, eq, inArray, isNull, lte } from 'drizzle-orm';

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

  listByThread(threadId: string, limit: number): Promise<Message[]> {
    return this.db
      .select()
      .from(messagesTable)
      .where(eq(messagesTable.threadId, threadId))
      .orderBy(asc(messagesTable.createdAt), asc(messagesTable.id))
      .limit(limit);
  }

  listPending(threadId: string, now: Date): Promise<Message[]> {
    return this.db
      .select()
      .from(messagesTable)
      .where(
        and(
          eq(messagesTable.threadId, threadId),
          isNull(messagesTable.taskId),
          isNull(messagesTable.ackedAt),
          lte(messagesTable.deliverAt, now),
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
      .set({ taskId })
      .where(inArray(messagesTable.id, [...messageIds]));
  }

  listByTask(taskId: string): Promise<Message[]> {
    return this.db
      .select()
      .from(messagesTable)
      .where(eq(messagesTable.taskId, taskId))
      .orderBy(asc(messagesTable.createdAt), asc(messagesTable.id));
  }

  async acknowledgeTask(taskId: string, ackedAt: Date): Promise<void> {
    await this.db
      .update(messagesTable)
      .set({ ackedAt })
      .where(and(eq(messagesTable.taskId, taskId), isNull(messagesTable.ackedAt)));
  }

  async countByTaskAndRole(taskId: string, role: Message['role']): Promise<number> {
    const [row] = await this.db
      .select({ total: count() })
      .from(messagesTable)
      .where(and(eq(messagesTable.taskId, taskId), eq(messagesTable.role, role)));
    return row?.total ?? 0;
  }
}

import { and, desc, eq, isNull } from 'drizzle-orm';

import type { DatabaseExecutor } from '../../common/models/database.model.ts';
import { threadsTable } from '../entities/thread.entity.ts';
import type { ThreadRepositoryPort } from '../models/thread-repository.model.ts';
import type { NewThread, Thread } from '../models/thread.model.ts';

export class ThreadRepository implements ThreadRepositoryPort {
  private readonly db: DatabaseExecutor;

  constructor(db: DatabaseExecutor) {
    this.db = db;
  }

  async insert(thread: NewThread): Promise<Thread> {
    const [row] = await this.db.insert(threadsTable).values(thread).returning();
    if (!row) {
      throw new Error('thread insert returned no row');
    }
    return row;
  }

  async findById(id: string): Promise<Thread | undefined> {
    const [row] = await this.db.select().from(threadsTable).where(eq(threadsTable.id, id)).limit(1);
    return row;
  }

  async findByIdForUpdate(id: string): Promise<Thread | undefined> {
    const [row] = await this.db.select().from(threadsTable).where(eq(threadsTable.id, id)).for('update').limit(1);
    return row;
  }

  listByOwner(ownerUserId: string, limit: number): Promise<Thread[]> {
    return this.db
      .select()
      .from(threadsTable)
      .where(and(eq(threadsTable.ownerUserId, ownerUserId), isNull(threadsTable.archivedAt)))
      .orderBy(desc(threadsTable.updatedAt))
      .limit(limit);
  }

  async setActiveTask(threadId: string, taskId: string): Promise<void> {
    await this.db
      .update(threadsTable)
      .set({ activeTaskId: taskId, updatedAt: new Date() })
      .where(eq(threadsTable.id, threadId));
  }

  async releaseActiveTask(threadId: string, taskId: string): Promise<boolean> {
    const released = await this.db
      .update(threadsTable)
      .set({ activeTaskId: null, updatedAt: new Date() })
      .where(and(eq(threadsTable.id, threadId), eq(threadsTable.activeTaskId, taskId)))
      .returning({ id: threadsTable.id });
    return released.length > 0;
  }

  async touch(threadId: string): Promise<void> {
    await this.db.update(threadsTable).set({ updatedAt: new Date() }).where(eq(threadsTable.id, threadId));
  }
}

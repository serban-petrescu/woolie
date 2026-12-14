import { and, desc, eq } from 'drizzle-orm';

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

  listRecent(limit: number): Promise<Thread[]> {
    return this.db.select().from(threadsTable).orderBy(desc(threadsTable.lastActivityAt)).limit(limit);
  }

  async setActiveTask(threadId: string, taskId: string): Promise<void> {
    await this.db.update(threadsTable).set({ activeTaskId: taskId }).where(eq(threadsTable.id, threadId));
  }

  async releaseActiveTask(threadId: string, taskId: string): Promise<boolean> {
    const released = await this.db
      .update(threadsTable)
      .set({ activeTaskId: null })
      .where(and(eq(threadsTable.id, threadId), eq(threadsTable.activeTaskId, taskId)))
      .returning({ id: threadsTable.id });
    return released.length > 0;
  }

  async recordActivity(threadId: string, at: Date): Promise<void> {
    await this.db.update(threadsTable).set({ lastActivityAt: at }).where(eq(threadsTable.id, threadId));
  }
}

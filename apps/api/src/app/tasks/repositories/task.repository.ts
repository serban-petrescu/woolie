import { and, asc, desc, eq, isNotNull, isNull } from 'drizzle-orm';

import type { DatabaseExecutor } from '../../common/models/database.model.ts';
import { tasksTable } from '../entities/task.entity.ts';
import type { TaskRepositoryPort } from '../models/task-repository.model.ts';
import type { NewTask, Task, TaskStatus } from '../models/task.model.ts';

export class TaskRepository implements TaskRepositoryPort {
  private readonly db: DatabaseExecutor;

  constructor(db: DatabaseExecutor) {
    this.db = db;
  }

  async insert(task: NewTask): Promise<Task> {
    const [row] = await this.db.insert(tasksTable).values(task).returning();
    if (!row) {
      throw new Error('task insert returned no row');
    }
    return row;
  }

  async findById(id: string): Promise<Task | undefined> {
    const [row] = await this.db.select().from(tasksTable).where(eq(tasksTable.id, id)).limit(1);
    return row;
  }

  async recordProviderRun(taskId: string, providerRunId: string): Promise<void> {
    await this.db.update(tasksTable).set({ providerRunId }).where(eq(tasksTable.id, taskId));
  }

  async claimStart(taskId: string, startedAt: Date): Promise<boolean> {
    const claimed = await this.db
      .update(tasksTable)
      .set({ status: 'running', startedAt })
      .where(and(eq(tasksTable.id, taskId), eq(tasksTable.status, 'queued'), isNull(tasksTable.startedAt)))
      .returning({ id: tasksTable.id });
    return claimed.length > 0;
  }

  async recordSession(taskId: string, sessionKey: string): Promise<void> {
    await this.db.update(tasksTable).set({ sessionKey }).where(eq(tasksTable.id, taskId));
  }

  async findLatestSessionKey(threadId: string): Promise<string | undefined> {
    const [row] = await this.db
      .select({ sessionKey: tasksTable.sessionKey })
      .from(tasksTable)
      .where(and(eq(tasksTable.threadId, threadId), isNotNull(tasksTable.sessionKey)))
      .orderBy(desc(tasksTable.createdAt))
      .limit(1);
    return row?.sessionKey ?? undefined;
  }

  listByThread(threadId: string): Promise<Task[]> {
    return this.db
      .select()
      .from(tasksTable)
      .where(eq(tasksTable.threadId, threadId))
      .orderBy(asc(tasksTable.createdAt), asc(tasksTable.id));
  }

  async finish(
    taskId: string,
    status: Extract<TaskStatus, 'succeeded' | 'failed'>,
    finishedAt: Date,
    errorText?: string,
  ): Promise<void> {
    await this.db
      .update(tasksTable)
      .set({ status, finishedAt, errorText: errorText ?? null })
      .where(eq(tasksTable.id, taskId));
  }
}

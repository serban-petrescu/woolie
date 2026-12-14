import { eq } from 'drizzle-orm';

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

  async setProviderRunRef(taskId: string, providerRunRef: string): Promise<void> {
    await this.db.update(tasksTable).set({ providerRunRef }).where(eq(tasksTable.id, taskId));
  }

  async markRunning(taskId: string, startedAt: Date): Promise<void> {
    await this.db.update(tasksTable).set({ status: 'running', startedAt }).where(eq(tasksTable.id, taskId));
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

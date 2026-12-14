import type { NewTask, Task, TaskStatus } from './task.model.ts';

export interface TaskRepositoryPort {
  insert(task: NewTask): Promise<Task>;
  findById(id: string): Promise<Task | undefined>;
  setProviderRunRef(taskId: string, providerRunRef: string): Promise<void>;
  markRunning(taskId: string, startedAt: Date): Promise<void>;
  finish(
    taskId: string,
    status: Extract<TaskStatus, 'succeeded' | 'failed'>,
    finishedAt: Date,
    errorText?: string,
  ): Promise<void>;
}

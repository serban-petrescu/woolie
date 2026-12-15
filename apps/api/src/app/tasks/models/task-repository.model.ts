import type { NewTask, Task, TaskStatus } from './task.model.ts';

export interface TaskRepositoryPort {
  insert(task: NewTask): Promise<Task>;
  findById(id: string): Promise<Task | undefined>;
  recordProviderRun(taskId: string, providerRunId: string): Promise<void>;
  // Marks the task running only if it has not started yet; false means a worker already claimed it.
  claimStart(taskId: string, startedAt: Date): Promise<boolean>;
  recordSession(taskId: string, sessionKey: string): Promise<void>;
  // The most recent finished turn on the thread that saved a session, if any.
  findLatestSessionKey(threadId: string): Promise<string | undefined>;
  listByThread(threadId: string): Promise<Task[]>;
  finish(
    taskId: string,
    status: Extract<TaskStatus, 'succeeded' | 'failed'>,
    finishedAt: Date,
    errorText?: string,
  ): Promise<void>;
}

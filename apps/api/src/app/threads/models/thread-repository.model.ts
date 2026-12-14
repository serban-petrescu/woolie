import type { NewThread, Thread } from './thread.model.ts';

export interface ThreadRepositoryPort {
  insert(thread: NewThread): Promise<Thread>;
  findById(id: string): Promise<Thread | undefined>;
  // Adds the thread row to the transaction's conflict set so concurrent steps on one thread serialize.
  findByIdForUpdate(id: string): Promise<Thread | undefined>;
  listByOwner(ownerUserId: string, limit: number): Promise<Thread[]>;
  setActiveTask(threadId: string, taskId: string): Promise<void>;
  // Clears the active task only if it is still `taskId`; returns false when another task took over.
  releaseActiveTask(threadId: string, taskId: string): Promise<boolean>;
  touch(threadId: string): Promise<void>;
}

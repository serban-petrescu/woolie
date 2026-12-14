import type { Message, NewMessage } from './message.model.ts';

export interface MessageRepositoryPort {
  insert(message: NewMessage): Promise<Message>;
  listByThread(threadId: string, limit: number): Promise<Message[]>;
  // Due messages not yet claimed by any task: the thread's mailbox.
  listPending(threadId: string, now: Date): Promise<Message[]>;
  claimForTask(messageIds: readonly string[], taskId: string): Promise<void>;
  listByTask(taskId: string): Promise<Message[]>;
  acknowledgeTask(taskId: string, ackedAt: Date): Promise<void>;
  countByTaskAndRole(taskId: string, role: Message['role']): Promise<number>;
}

import type { Message, NewMessage } from './message.model.ts';

export interface MessageRepositoryPort {
  insert(message: NewMessage): Promise<Message>;
  listLatestByThread(threadId: string, limit: number): Promise<Message[]>;
  countByThread(threadId: string): Promise<number>;
  // Human and system messages no turn has consumed yet: the thread's mailbox.
  listPending(threadId: string): Promise<Message[]>;
  claimForTask(messageIds: readonly string[], taskId: string): Promise<void>;
  listClaimedBy(taskId: string): Promise<Message[]>;
  countAuthoredBy(taskId: string): Promise<number>;
}

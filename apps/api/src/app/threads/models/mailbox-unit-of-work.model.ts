import type { LessonRepositoryPort } from '../../lessons/models/lesson-repository.model.ts';
import type { TaskRepositoryPort } from '../../tasks/models/task-repository.model.ts';
import type { MessageRepositoryPort } from './message-repository.model.ts';
import type { ThreadRepositoryPort } from './thread-repository.model.ts';

export interface MailboxRepositories {
  threads: ThreadRepositoryPort;
  messages: MessageRepositoryPort;
  tasks: TaskRepositoryPort;
  // A human reply settles the lessons it names in the same transaction that records it.
  lessons: LessonRepositoryPort;
}

// Runs work against repositories bound to one transaction, retrying the whole callback on write conflicts.
// The callback must therefore be free of side effects outside the database.
export interface MailboxUnitOfWork {
  run<T>(work: (repositories: MailboxRepositories) => Promise<T>): Promise<T>;
}

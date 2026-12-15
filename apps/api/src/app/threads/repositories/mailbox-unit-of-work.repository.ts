import type { Database } from '../../common/models/database.model.ts';
import { withOccRetry } from '../../common/utils/occ-retry.util.ts';
import { LessonRepository } from '../../lessons/repositories/lesson.repository.ts';
import { TaskRepository } from '../../tasks/repositories/task.repository.ts';
import type { MailboxRepositories, MailboxUnitOfWork } from '../models/mailbox-unit-of-work.model.ts';
import { MessageRepository } from './message.repository.ts';
import { ThreadRepository } from './thread.repository.ts';

export class DrizzleMailboxUnitOfWork implements MailboxUnitOfWork {
  private readonly db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  run<T>(work: (repositories: MailboxRepositories) => Promise<T>): Promise<T> {
    return withOccRetry(() =>
      this.db.transaction((tx) =>
        work({
          threads: new ThreadRepository(tx),
          messages: new MessageRepository(tx),
          tasks: new TaskRepository(tx),
          lessons: new LessonRepository(tx),
        }),
      ),
    );
  }
}

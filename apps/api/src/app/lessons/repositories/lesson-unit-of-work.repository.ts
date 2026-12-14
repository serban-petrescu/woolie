import type { Database } from '../../common/models/database.model.ts';
import { withOccRetry } from '../../common/utils/occ-retry.util.ts';
import type { LessonRepositoryPort, LessonUnitOfWork } from '../models/lesson-repository.model.ts';
import { LessonRepository } from './lesson.repository.ts';

export class DrizzleLessonUnitOfWork implements LessonUnitOfWork {
  private readonly db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  run<T>(work: (lessons: LessonRepositoryPort) => Promise<T>): Promise<T> {
    return withOccRetry(() => this.db.transaction((tx) => work(new LessonRepository(tx))));
  }
}

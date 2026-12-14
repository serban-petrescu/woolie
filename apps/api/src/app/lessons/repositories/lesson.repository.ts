import { and, asc, eq } from 'drizzle-orm';

import type { DatabaseExecutor } from '../../common/models/database.model.ts';
import { lessonsTable } from '../entities/lesson.entity.ts';
import type { LessonRepositoryPort } from '../models/lesson-repository.model.ts';
import type { Lesson, LessonKind, LessonStatus, NewLesson } from '../models/lesson.model.ts';

export class LessonRepository implements LessonRepositoryPort {
  private readonly db: DatabaseExecutor;

  constructor(db: DatabaseExecutor) {
    this.db = db;
  }

  listActive(kind: LessonKind): Promise<Lesson[]> {
    return this.db
      .select()
      .from(lessonsTable)
      .where(and(eq(lessonsTable.kind, kind), eq(lessonsTable.status, 'active')))
      .orderBy(asc(lessonsTable.name));
  }

  async insert(lesson: NewLesson): Promise<Lesson> {
    const [row] = await this.db.insert(lessonsTable).values(lesson).returning();
    if (!row) {
      throw new Error('lesson insert returned no row');
    }
    return row;
  }

  async deactivate(id: string, status: Exclude<LessonStatus, 'active'>): Promise<boolean> {
    const updated = await this.db
      .update(lessonsTable)
      .set({ status })
      .where(and(eq(lessonsTable.id, id), eq(lessonsTable.status, 'active')))
      .returning({ id: lessonsTable.id });
    return updated.length > 0;
  }
}

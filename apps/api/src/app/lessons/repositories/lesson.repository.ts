import { and, asc, eq, isNotNull, isNull } from 'drizzle-orm';

import type { DatabaseExecutor } from '../../common/models/database.model.ts';
import { tasksTable } from '../../tasks/entities/task.entity.ts';
import { lessonsTable } from '../entities/lesson.entity.ts';
import type { LessonRepositoryPort } from '../models/lesson-repository.model.ts';
import type {
  Lesson,
  LessonDecision,
  LessonKind,
  LessonStatus,
  NewLesson,
  SettledLessonStatus,
} from '../models/lesson.model.ts';

export class LessonRepository implements LessonRepositoryPort {
  private readonly db: DatabaseExecutor;

  constructor(db: DatabaseExecutor) {
    this.db = db;
  }

  async findById(id: string): Promise<Lesson | undefined> {
    const [row] = await this.db.select().from(lessonsTable).where(eq(lessonsTable.id, id)).limit(1);
    return row;
  }

  async findActiveByName(name: string): Promise<Lesson | undefined> {
    const [row] = await this.db
      .select()
      .from(lessonsTable)
      .where(and(eq(lessonsTable.name, name), eq(lessonsTable.status, 'active')))
      .limit(1);
    return row;
  }

  listActive(kind: LessonKind): Promise<Lesson[]> {
    return this.db
      .select()
      .from(lessonsTable)
      .where(and(eq(lessonsTable.kind, kind), eq(lessonsTable.status, 'active')))
      .orderBy(asc(lessonsTable.name));
  }

  listActiveSeeds(kind: LessonKind): Promise<Lesson[]> {
    return this.db
      .select()
      .from(lessonsTable)
      .where(and(eq(lessonsTable.kind, kind), eq(lessonsTable.status, 'active'), isNull(lessonsTable.proposedByTaskId)))
      .orderBy(asc(lessonsTable.name));
  }

  listLearned(status?: LessonStatus): Promise<Lesson[]> {
    return this.db
      .select()
      .from(lessonsTable)
      .where(
        and(
          isNotNull(lessonsTable.proposedByTaskId),
          status === undefined ? undefined : eq(lessonsTable.status, status),
        ),
      )
      .orderBy(asc(lessonsTable.createdAt), asc(lessonsTable.id));
  }

  // A proposal reaches its thread through the task that made it, so the thread is never stored twice.
  async listProposedOnThread(threadId: string): Promise<Lesson[]> {
    const rows = await this.db
      .select({ lesson: lessonsTable })
      .from(lessonsTable)
      .innerJoin(tasksTable, eq(tasksTable.id, lessonsTable.proposedByTaskId))
      .where(eq(tasksTable.threadId, threadId))
      .orderBy(asc(lessonsTable.createdAt), asc(lessonsTable.id));
    return rows.map((row) => row.lesson);
  }

  async insert(lesson: NewLesson): Promise<Lesson> {
    const [row] = await this.db.insert(lessonsTable).values(lesson).returning();
    if (!row) {
      throw new Error('lesson insert returned no row');
    }
    return row;
  }

  async deactivate(id: string, status: 'superseded' | 'retired'): Promise<boolean> {
    const updated = await this.db
      .update(lessonsTable)
      .set({ status })
      .where(and(eq(lessonsTable.id, id), eq(lessonsTable.status, 'active')))
      .returning({ id: lessonsTable.id });
    return updated.length > 0;
  }

  async settle(id: string, status: SettledLessonStatus, decision: LessonDecision): Promise<boolean> {
    const updated = await this.db
      .update(lessonsTable)
      .set({ status, ...decision })
      .where(and(eq(lessonsTable.id, id), eq(lessonsTable.status, 'proposed')))
      .returning({ id: lessonsTable.id });
    return updated.length > 0;
  }

  async withdraw(id: string): Promise<boolean> {
    const updated = await this.db
      .update(lessonsTable)
      .set({ status: 'withdrawn' })
      .where(and(eq(lessonsTable.id, id), eq(lessonsTable.status, 'proposed')))
      .returning({ id: lessonsTable.id });
    return updated.length > 0;
  }
}

import type { Lesson, LessonKind, LessonStatus, NewLesson } from './lesson.model.ts';

export interface LessonRepositoryPort {
  listActive(kind: LessonKind): Promise<Lesson[]>;
  insert(lesson: NewLesson): Promise<Lesson>;
  // Moves a version out of `active` only if it is still active; false means another writer got there first.
  deactivate(id: string, status: Exclude<LessonStatus, 'active'>): Promise<boolean>;
}

// Runs work against a repository bound to one transaction, retrying the whole callback on write conflicts.
export interface LessonUnitOfWork {
  run<T>(work: (lessons: LessonRepositoryPort) => Promise<T>): Promise<T>;
}

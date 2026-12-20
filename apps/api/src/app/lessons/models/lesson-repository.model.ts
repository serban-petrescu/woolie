import type {
  Lesson,
  LessonDecision,
  LessonKind,
  LessonStatus,
  NewLesson,
  SettledLessonStatus,
} from './lesson.model.ts';

export interface LessonRepositoryPort {
  findById(id: string): Promise<Lesson | undefined>;
  findActiveByName(name: string): Promise<Lesson | undefined>;
  listActive(kind: LessonKind): Promise<Lesson[]>;
  listActiveSeeds(kind: LessonKind): Promise<Lesson[]>;
  listLearned(status?: LessonStatus): Promise<Lesson[]>;
  // Lessons proposed by any turn on the thread, oldest first.
  listProposedOnThread(threadId: string): Promise<Lesson[]>;
  insert(lesson: NewLesson): Promise<Lesson>;
  // Moves a version out of `active` only if it is still active; false means another writer got there first.
  deactivate(id: string, status: 'superseded' | 'retired'): Promise<boolean>;
  // Settles a proposal only if it is still proposed; false means it was settled already.
  settle(id: string, status: SettledLessonStatus, decision: LessonDecision): Promise<boolean>;
  // Withdraws a proposal only if it is still proposed and returns the stored row; undefined means a human settled it
  // first.
  withdraw(id: string): Promise<Lesson | undefined>;
}

// Runs work against a repository bound to one transaction, retrying the whole callback on write conflicts.
export interface LessonUnitOfWork {
  run<T>(work: (lessons: LessonRepositoryPort) => Promise<T>): Promise<T>;
}

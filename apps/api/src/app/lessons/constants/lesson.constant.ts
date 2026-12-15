import { LESSON_KINDS, LESSON_STATUSES } from '@woolie/shared/constants/lesson.constant';

export { LESSON_KINDS, LESSON_STATUSES };
export const SETTLED_LESSON_STATUSES = ['active', 'rejected'] as const satisfies readonly LessonStatus[];

export type LessonKind = (typeof LESSON_KINDS)[number];
export type LessonStatus = (typeof LESSON_STATUSES)[number];
export type SettledLessonStatus = (typeof SETTLED_LESSON_STATUSES)[number];

export const LESSON_KINDS = ['skill', 'memory'] as const;

// Seeds are only ever active, superseded, or retired; proposed and rejected exist only for learned lessons.
export const LESSON_STATUSES = ['proposed', 'active', 'rejected', 'superseded', 'retired'] as const;
export const SETTLED_LESSON_STATUSES = ['active', 'rejected'] as const;

export type LessonKind = (typeof LESSON_KINDS)[number];
export type LessonStatus = (typeof LESSON_STATUSES)[number];
export type SettledLessonStatus = (typeof SETTLED_LESSON_STATUSES)[number];

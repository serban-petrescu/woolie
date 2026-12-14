// Memories join as a second kind when proposals ship; each new kind widens the CHECK constraint.
export const LESSON_KINDS = ['skill'] as const;

// A lesson version is never deleted: a newer version supersedes it, or it is retired without a successor.
export const LESSON_STATUSES = ['active', 'superseded', 'retired'] as const;

export type LessonKind = (typeof LESSON_KINDS)[number];
export type LessonStatus = (typeof LESSON_STATUSES)[number];

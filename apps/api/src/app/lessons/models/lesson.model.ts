import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

import { LESSON_KINDS, LESSON_STATUSES } from '../constants/lesson.constant.ts';
import { lessonsTable } from '../entities/lesson.entity.ts';

// The CHECK constraints and these refinements are built from the same constants.
const refinements = { kind: z.enum(LESSON_KINDS), status: z.enum(LESSON_STATUSES) };

export const lessonSchema = createSelectSchema(lessonsTable, refinements);
export const newLessonSchema = createInsertSchema(lessonsTable, refinements);

export type Lesson = z.infer<typeof lessonSchema>;
export type NewLesson = z.infer<typeof newLessonSchema>;
export type { LessonKind, LessonStatus, SettledLessonStatus } from '../constants/lesson.constant.ts';

// A seed skill as the repository defines it: the content of one version, before it has an id.
export interface SkillSeed {
  name: string;
  description: string;
  bodyText: string;
}

export interface SeedSyncResult {
  inserted: number;
  superseded: number;
  retired: number;
}

export interface LessonProposal {
  taskId: string;
  threadId: string;
  kind: z.infer<typeof refinements.kind>;
  name: string;
  description: string;
  bodyText: string;
  // An active learned lesson to replace, or a pending proposal on this thread to revise.
  replaces?: string | undefined;
}

export interface LessonWithdrawalRequest {
  taskId: string;
  threadId: string;
  lessonId: string;
}

// The settlement a human reply carries; both lists name proposals on the reply's thread.
export interface LessonSettlement {
  approve: readonly string[];
  reject: readonly string[];
}

export interface LessonDecision {
  decidedByUserId: string;
  decidedAt: Date;
  resolutionMessageId: string;
}

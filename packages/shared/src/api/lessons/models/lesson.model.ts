import { z } from 'zod';

import {
  LESSON_BODY_MAX_LENGTH,
  LESSON_DESCRIPTION_MAX_LENGTH,
  LESSON_NAME_MAX_LENGTH,
  LESSON_NAME_PATTERN,
} from '../../../constants/lesson.constant.ts';

export const lessonNameSchema = z.string().max(LESSON_NAME_MAX_LENGTH).regex(LESSON_NAME_PATTERN);
export const lessonKindSchema = z.enum(['skill', 'memory']);
export const lessonStatusSchema = z.enum(['proposed', 'active', 'rejected', 'superseded', 'retired']);
export const lessonDescriptionSchema = z.string().trim().min(1).max(LESSON_DESCRIPTION_MAX_LENGTH);
export const lessonBodySchema = z.string().trim().min(1).max(LESSON_BODY_MAX_LENGTH);

// What the agent needs to load a skill or memory: the description routes it, the body is read on demand.
export const skillResponseSchema = z.object({
  name: lessonNameSchema,
  description: lessonDescriptionSchema,
  body: lessonBodySchema,
});

export const lessonResponseSchema = z.object({
  id: z.string(),
  kind: lessonKindSchema,
  name: lessonNameSchema,
  description: z.string(),
  body: z.string(),
  status: lessonStatusSchema,
  // Null for seeds, which the repository owns.
  proposedByTaskId: z.string().nullable(),
  supersedesLessonId: z.string().nullable(),
  createdAt: z.iso.datetime(),
});

export type SkillResponse = z.infer<typeof skillResponseSchema>;
export type LessonResponse = z.infer<typeof lessonResponseSchema>;

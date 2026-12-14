import { z } from 'zod';

import {
  LESSON_BODY_MAX_LENGTH,
  LESSON_DESCRIPTION_MAX_LENGTH,
  LESSON_NAME_MAX_LENGTH,
  LESSON_NAME_PATTERN,
} from '../../../constants/lesson.constant.ts';

export const lessonNameSchema = z.string().max(LESSON_NAME_MAX_LENGTH).regex(LESSON_NAME_PATTERN);

// What the agent needs to load a skill: the name and description route it, the body is read on demand.
export const skillResponseSchema = z.object({
  name: lessonNameSchema,
  description: z.string().min(1).max(LESSON_DESCRIPTION_MAX_LENGTH),
  body: z.string().min(1).max(LESSON_BODY_MAX_LENGTH),
});

export type SkillResponse = z.infer<typeof skillResponseSchema>;

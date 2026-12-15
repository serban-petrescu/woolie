import type { LessonResponse, SkillResponse } from '@woolie/shared/api/lessons/models/lesson.model';

import type { Lesson } from '../models/lesson.model.ts';

export function toLessonResponse(lesson: Lesson): LessonResponse {
  return {
    id: lesson.id,
    kind: lesson.kind,
    name: lesson.name,
    description: lesson.description,
    body: lesson.bodyText,
    status: lesson.status,
    proposedByTaskId: lesson.proposedByTaskId,
    supersedesLessonId: lesson.supersedesLessonId,
    createdAt: lesson.createdAt.toISOString(),
  };
}

// The shape the worker installs: only what Pi or the memory index needs.
export function toInstallableLesson(lesson: Lesson): SkillResponse {
  return { name: lesson.name, description: lesson.description, body: lesson.bodyText };
}

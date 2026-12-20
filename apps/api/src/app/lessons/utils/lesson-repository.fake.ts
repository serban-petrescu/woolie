import { vi } from 'vitest';

import type { LessonRepositoryPort } from '../models/lesson-repository.model.ts';

// A typed fake of the port with no lessons; tests override only the calls they exercise.
export function createLessonRepositoryFake() {
  return {
    findById: vi.fn<LessonRepositoryPort['findById']>().mockResolvedValue(undefined),
    findActiveByName: vi.fn<LessonRepositoryPort['findActiveByName']>().mockResolvedValue(undefined),
    listActive: vi.fn<LessonRepositoryPort['listActive']>().mockResolvedValue([]),
    listActiveSeeds: vi.fn<LessonRepositoryPort['listActiveSeeds']>().mockResolvedValue([]),
    listLearned: vi.fn<LessonRepositoryPort['listLearned']>().mockResolvedValue([]),
    listProposedOnThread: vi.fn<LessonRepositoryPort['listProposedOnThread']>().mockResolvedValue([]),
    insert: vi.fn<LessonRepositoryPort['insert']>(),
    deactivate: vi.fn<LessonRepositoryPort['deactivate']>().mockResolvedValue(true),
    settle: vi.fn<LessonRepositoryPort['settle']>().mockResolvedValue(true),
    withdraw: vi.fn<LessonRepositoryPort['withdraw']>().mockResolvedValue(undefined),
  } satisfies LessonRepositoryPort;
}

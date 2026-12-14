import { newId } from '@woolie/shared/utils/id.util';

import { getAppLogger } from '../../common/utils/logger.util.ts';
import type { LessonRepositoryPort, LessonUnitOfWork } from '../models/lesson-repository.model.ts';
import type { Lesson, SeedSyncResult, SkillSeed } from '../models/lesson.model.ts';

const logger = getAppLogger('lessons');

export class LessonService {
  private readonly unitOfWork: LessonUnitOfWork;

  constructor(unitOfWork: LessonUnitOfWork) {
    this.unitOfWork = unitOfWork;
  }

  activeSkills(): Promise<Lesson[]> {
    return this.unitOfWork.run((lessons) => lessons.listActive('skill'));
  }

  // The repository owns seed skills: a changed seed supersedes the active version, a removed seed retires it.
  // Every skill is a seed until learned skills ship; their sync must then leave learned skills alone.
  async syncSeedSkills(seeds: readonly SkillSeed[]): Promise<SeedSyncResult> {
    const result = await this.unitOfWork.run(async (lessons) => {
      const counts: SeedSyncResult = { inserted: 0, superseded: 0, retired: 0 };
      const active = new Map((await lessons.listActive('skill')).map((lesson) => [lesson.name, lesson]));
      for (const seed of seeds) {
        const current = active.get(seed.name);
        active.delete(seed.name);
        if (current && sameContent(current, seed)) {
          continue;
        }
        if (current) {
          await deactivateOrThrow(lessons, current, 'superseded');
          counts.superseded++;
        }
        await lessons.insert({ id: newId('lesson'), kind: 'skill', status: 'active', ...seed });
        counts.inserted++;
      }
      for (const orphan of active.values()) {
        await deactivateOrThrow(lessons, orphan, 'retired');
        counts.retired++;
      }
      return counts;
    });
    logger.info('seed skills synced', { ...result });
    return result;
  }
}

function sameContent(lesson: Lesson, seed: SkillSeed): boolean {
  return lesson.description === seed.description && lesson.bodyText === seed.bodyText;
}

async function deactivateOrThrow(
  lessons: LessonRepositoryPort,
  lesson: Lesson,
  status: 'superseded' | 'retired',
): Promise<void> {
  if (!(await lessons.deactivate(lesson.id, status))) {
    throw new Error(`lesson ${lesson.id} stopped being active while seeds were synced`);
  }
}

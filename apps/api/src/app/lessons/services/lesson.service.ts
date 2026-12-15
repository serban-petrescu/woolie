import { MEMORY_INDEX_MAX_ENTRIES } from '@woolie/shared/constants/lesson.constant';
import { newId } from '@woolie/shared/utils/id.util';

import { ConflictError, InvalidArgumentsError, NotFoundError } from '../../common/utils/errors.ts';
import { getAppLogger } from '../../common/utils/logger.util.ts';
import type { LessonRepositoryPort, LessonUnitOfWork } from '../models/lesson-repository.model.ts';
import type {
  Lesson,
  LessonDecision,
  LessonKind,
  LessonProposal,
  LessonSettlement,
  LessonStatus,
  SeedSyncResult,
  SkillSeed,
} from '../models/lesson.model.ts';

const logger = getAppLogger('lessons');

type ReplacementRequest = Pick<LessonProposal, 'kind' | 'name' | 'supersedesLessonId'>;

// Lessons change only two ways: the repository syncs seeds, and a human settles what a turn proposed.
export class LessonService {
  private readonly unitOfWork: LessonUnitOfWork;

  constructor(unitOfWork: LessonUnitOfWork) {
    this.unitOfWork = unitOfWork;
  }

  active(kind: LessonKind): Promise<Lesson[]> {
    return this.unitOfWork.run((lessons) => lessons.listActive(kind));
  }

  listLearned(status?: LessonStatus): Promise<Lesson[]> {
    return this.unitOfWork.run((lessons) => lessons.listLearned(status));
  }

  proposalsOnThread(threadId: string): Promise<Lesson[]> {
    return this.unitOfWork.run((lessons) => lessons.listProposedOnThread(threadId));
  }

  // The repository owns seed skills: a changed seed supersedes the active version, a removed seed retires it.
  // Learned lessons are never touched here.
  async syncSeedSkills(seeds: readonly SkillSeed[]): Promise<SeedSyncResult> {
    const result = await this.unitOfWork.run(async (lessons) => {
      const counts: SeedSyncResult = { inserted: 0, superseded: 0, retired: 0 };
      const active = new Map((await lessons.listActiveSeeds('skill')).map((lesson) => [lesson.name, lesson]));
      for (const seed of seeds) {
        const current = active.get(seed.name);
        active.delete(seed.name);
        if (current && sameContent(current, seed)) {
          continue;
        }
        if (current) {
          await deactivateOrThrow(lessons, current, 'superseded');
          counts.superseded++;
        } else {
          await assertNameFreeForSeed(lessons, seed.name);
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

  // A proposal changes nothing the agent sees until a human approves it, so these checks only give early
  // feedback; approval re-checks everything against the state at that moment.
  propose(proposal: LessonProposal): Promise<Lesson> {
    return this.unitOfWork.run(async (lessons) => {
      await assertReplaceable(lessons, proposal);
      if (proposal.kind === 'memory' && !proposal.supersedesLessonId) {
        await assertMemoryBudget(lessons);
      }
      return lessons.insert({
        id: newId('lesson'),
        kind: proposal.kind,
        name: proposal.name,
        description: proposal.description,
        bodyText: proposal.bodyText,
        status: 'proposed',
        proposedByTaskId: proposal.taskId,
        supersedesLessonId: proposal.supersedesLessonId ?? null,
      });
    });
  }

  // Runs inside the caller's transaction, so a human reply and the decisions it carries commit together.
  async settle(
    lessons: LessonRepositoryPort,
    threadId: string,
    settlement: LessonSettlement,
    decision: LessonDecision,
  ): Promise<void> {
    assertDisjoint(settlement);
    const onThread = new Map((await lessons.listProposedOnThread(threadId)).map((lesson) => [lesson.id, lesson]));
    const proposalOf = (id: string): Lesson => {
      const lesson = onThread.get(id);
      if (!lesson) {
        throw new InvalidArgumentsError(`lesson ${id} was not proposed on thread ${threadId}`);
      }
      if (lesson.status !== 'proposed') {
        throw new ConflictError(`lesson ${id} is already ${lesson.status}`);
      }
      return lesson;
    };
    for (const id of settlement.reject) {
      await settleOrThrow(lessons, proposalOf(id), 'rejected', decision);
    }
    for (const id of settlement.approve) {
      await approve(lessons, proposalOf(id), decision);
    }
  }
}

async function approve(lessons: LessonRepositoryPort, proposal: Lesson, decision: LessonDecision): Promise<void> {
  const replacement = {
    kind: proposal.kind,
    name: proposal.name,
    supersedesLessonId: proposal.supersedesLessonId ?? undefined,
  };
  await assertReplaceable(lessons, replacement);
  if (replacement.supersedesLessonId) {
    if (!(await lessons.deactivate(replacement.supersedesLessonId, 'superseded'))) {
      throw new ConflictError(`the lesson ${proposal.id} replaces is no longer active; ask Woolie to propose again`);
    }
  } else if (proposal.kind === 'memory') {
    await assertMemoryBudget(lessons);
  }
  await settleOrThrow(lessons, proposal, 'active', decision);
}

// A learned lesson may replace only an active learned lesson of the same kind and name; a seed changes through
// a pull request. Without a replacement target, the name must be free.
async function assertReplaceable(lessons: LessonRepositoryPort, request: ReplacementRequest): Promise<void> {
  if (!request.supersedesLessonId) {
    const holder = await lessons.findActiveByName(request.name);
    if (holder) {
      throw new ConflictError(
        holder.proposedByTaskId
          ? `an active lesson named ${request.name} exists (${holder.id}); propose a replacement of it instead`
          : `${request.name} is a seed skill; seed skills change through a pull request`,
      );
    }
    return;
  }
  const target = await lessons.findById(request.supersedesLessonId);
  if (!target) {
    throw new NotFoundError(`lesson ${request.supersedesLessonId} does not exist`);
  }
  if (!target.proposedByTaskId) {
    throw new ConflictError(`${target.name} is a seed skill; seed skills change through a pull request`);
  }
  if (target.status !== 'active') {
    throw new ConflictError(`lesson ${target.id} is ${target.status}, not active`);
  }
  if (target.kind !== request.kind || target.name !== request.name) {
    throw new InvalidArgumentsError(`a replacement keeps the ${target.kind} kind and the name ${target.name}`);
  }
}

// Every active memory is listed in every turn's prompt; past the cap, memories must be consolidated or retired.
async function assertMemoryBudget(lessons: LessonRepositoryPort): Promise<void> {
  const count = (await lessons.listActive('memory')).length;
  if (count >= MEMORY_INDEX_MAX_ENTRIES) {
    throw new ConflictError(
      `${String(count)} memories are active, the most a turn's prompt carries; consolidate or replace existing ones`,
    );
  }
}

function assertDisjoint(settlement: LessonSettlement): void {
  const ids = [...settlement.approve, ...settlement.reject];
  if (new Set(ids).size !== ids.length) {
    throw new InvalidArgumentsError('each lesson may be approved or rejected once per reply');
  }
}

async function settleOrThrow(
  lessons: LessonRepositoryPort,
  proposal: Lesson,
  status: 'active' | 'rejected',
  decision: LessonDecision,
): Promise<void> {
  if (!(await lessons.settle(proposal.id, status, decision))) {
    throw new ConflictError(`lesson ${proposal.id} was settled by someone else`);
  }
}

function sameContent(lesson: Lesson, seed: SkillSeed): boolean {
  return lesson.description === seed.description && lesson.bodyText === seed.bodyText;
}

async function assertNameFreeForSeed(lessons: LessonRepositoryPort, name: string): Promise<void> {
  const holder = await lessons.findActiveByName(name);
  if (holder) {
    throw new Error(`seed ${name} collides with the active learned lesson ${holder.id}; retire or rename one of them`);
  }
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

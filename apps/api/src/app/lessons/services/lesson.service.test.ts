import { MEMORY_INDEX_MAX_ENTRIES } from '@woolie/shared/constants/lesson.constant';
import { describe, expect, it } from 'vitest';

import { ConflictError, InvalidArgumentsError } from '../../common/utils/errors.ts';
import type { Lesson } from '../models/lesson.model.ts';
import { createLessonRepositoryFake } from '../utils/lesson-repository.fake.ts';
import { LessonService } from './lesson.service.ts';

const NOW = new Date('2026-12-14T10:00:00Z');
const DECISION = { decidedByUserId: 'usr_1', decidedAt: NOW, resolutionMessageId: 'msg_1' };

function lesson(overrides: Partial<Lesson>): Lesson {
  return {
    id: 'les_1',
    kind: 'memory',
    name: 'verdict-first',
    description: 'Serban wants the verdict first',
    bodyText: 'Lead with the answer.',
    status: 'active',
    createdAt: NOW,
    proposedByTaskId: 'tsk_1',
    supersedesLessonId: null,
    decidedByUserId: null,
    decidedAt: null,
    resolutionMessageId: null,
    ...overrides,
  };
}

function createService() {
  const lessons = createLessonRepositoryFake();
  return { lessons, service: new LessonService({ run: (work) => work(lessons) }) };
}

const proposal = {
  taskId: 'tsk_1',
  threadId: 'k7m2p9x4q2',
  kind: 'memory' as const,
  name: 'verdict-first',
  description: 'Serban wants the verdict first',
  bodyText: 'Lead with the answer.',
};

describe('LessonService.propose', () => {
  it('records a proposal that changes nothing until a human approves it', async () => {
    const { service, lessons } = createService();

    await service.propose(proposal);

    expect(lessons.insert).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'proposed', proposedByTaskId: 'tsk_1', supersedesLessonId: null }),
    );
  });

  it('points a duplicate name at the lesson to replace', async () => {
    const { service, lessons } = createService();
    lessons.findActiveByName.mockResolvedValue(lesson({ id: 'les_9' }));

    await expect(service.propose(proposal)).rejects.toThrow('propose a replacement of it instead');
  });

  it('sends changes to a seed skill through a pull request', async () => {
    const { service, lessons } = createService();
    lessons.findById.mockResolvedValue(lesson({ id: 'les_seed', kind: 'skill', proposedByTaskId: null }));

    await expect(
      service.propose({ ...proposal, kind: 'skill', name: 'verdict-first', replaces: 'les_seed' }),
    ).rejects.toThrow('pull request');
  });

  it('refuses a replacement that renames the lesson or changes its kind', async () => {
    const { service, lessons } = createService();
    lessons.findById.mockResolvedValue(lesson({ id: 'les_9', name: 'other-name' }));

    await expect(service.propose({ ...proposal, replaces: 'les_9' })).rejects.toThrow(InvalidArgumentsError);
  });

  it('refuses a new memory once the prompt carries as many as it may', async () => {
    const { service, lessons } = createService();
    lessons.listActive.mockResolvedValue(
      Array.from({ length: MEMORY_INDEX_MAX_ENTRIES }, (_, index) => lesson({ id: `les_${String(index)}` })),
    );

    await expect(service.propose(proposal)).rejects.toThrow('consolidate or replace');
  });
});

describe('LessonService revising and withdrawing', () => {
  it('revises a pending draft of the thread: withdraws it and keeps what it replaced', async () => {
    const { service, lessons } = createService();
    lessons.listProposedOnThread.mockResolvedValue([
      lesson({ id: 'les_draft', status: 'proposed', supersedesLessonId: 'les_old' }),
    ]);
    lessons.findById.mockResolvedValue(lesson({ id: 'les_old' }));
    lessons.withdraw.mockResolvedValue(lesson({ id: 'les_draft', status: 'withdrawn' }));

    await service.propose({ ...proposal, replaces: 'les_draft' });

    expect(lessons.withdraw).toHaveBeenCalledWith('les_draft');
    expect(lessons.insert).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'proposed', supersedesLessonId: 'les_old' }),
    );
  });

  it('refuses a revision that renames the draft', async () => {
    const { service, lessons } = createService();
    lessons.listProposedOnThread.mockResolvedValue([lesson({ id: 'les_draft', status: 'proposed' })]);

    await expect(service.propose({ ...proposal, name: 'other', replaces: 'les_draft' })).rejects.toThrow(
      InvalidArgumentsError,
    );
    expect(lessons.withdraw).not.toHaveBeenCalled();
  });

  it("refuses to revise another thread's pending proposal", async () => {
    const { service, lessons } = createService();
    lessons.findById.mockResolvedValue(lesson({ id: 'les_elsewhere', status: 'proposed' }));

    await expect(service.propose({ ...proposal, replaces: 'les_elsewhere' })).rejects.toThrow('another thread');
  });

  it('returns the row as stored after withdrawing it', async () => {
    const { service, lessons } = createService();
    const stored = lesson({ id: 'les_1', status: 'withdrawn' });
    lessons.listProposedOnThread.mockResolvedValue([lesson({ id: 'les_1', status: 'proposed' })]);
    lessons.withdraw.mockResolvedValue(stored);

    await expect(service.withdraw({ taskId: 'tsk_2', threadId: 'k7m2p9x4q2', lessonId: 'les_1' })).resolves.toBe(
      stored,
    );
  });

  it('refuses a withdrawal that loses the race to a human decision', async () => {
    const { service, lessons } = createService();
    lessons.listProposedOnThread.mockResolvedValue([lesson({ id: 'les_1', status: 'proposed' })]);

    await expect(service.withdraw({ taskId: 'tsk_2', threadId: 'k7m2p9x4q2', lessonId: 'les_1' })).rejects.toThrow(
      ConflictError,
    );
  });

  it('refuses to withdraw what a human already settled', async () => {
    const { service, lessons } = createService();
    lessons.listProposedOnThread.mockResolvedValue([lesson({ id: 'les_1', status: 'rejected' })]);

    await expect(service.withdraw({ taskId: 'tsk_2', threadId: 'k7m2p9x4q2', lessonId: 'les_1' })).rejects.toThrow(
      ConflictError,
    );
    expect(lessons.withdraw).not.toHaveBeenCalled();
  });
});

describe('LessonService.settle', () => {
  it('refuses to approve and reject the same lesson in one reply', async () => {
    const { service, lessons } = createService();

    await expect(
      service.settle(lessons, 'k7m2p9x4q2', { approve: ['les_1'], reject: ['les_1'] }, DECISION),
    ).rejects.toThrow(InvalidArgumentsError);
    expect(lessons.settle).not.toHaveBeenCalled();
  });

  it('refuses a lesson that is already settled', async () => {
    const { service, lessons } = createService();
    lessons.listProposedOnThread.mockResolvedValue([lesson({ status: 'rejected' })]);

    await expect(service.settle(lessons, 'k7m2p9x4q2', { approve: ['les_1'], reject: [] }, DECISION)).rejects.toThrow(
      ConflictError,
    );
  });

  it('supersedes the replaced version before activating its replacement', async () => {
    const { service, lessons } = createService();
    const original = lesson({ id: 'les_old' });
    lessons.listProposedOnThread.mockResolvedValue([
      lesson({ id: 'les_new', status: 'proposed', supersedesLessonId: original.id }),
    ]);
    lessons.findById.mockResolvedValue(original);

    await service.settle(lessons, 'k7m2p9x4q2', { approve: ['les_new'], reject: [] }, DECISION);

    expect(lessons.deactivate).toHaveBeenCalledWith('les_old', 'superseded');
    expect(lessons.settle).toHaveBeenCalledWith('les_new', 'active', DECISION);
  });
});

describe('LessonService.syncSeedSkills', () => {
  it('refuses a new seed whose name a learned lesson already holds', async () => {
    const { service, lessons } = createService();
    lessons.findActiveByName.mockResolvedValue(lesson({ kind: 'skill', name: 'woolie-engineering' }));

    await expect(
      service.syncSeedSkills([{ name: 'woolie-engineering', description: 'd', bodyText: 'b' }]),
    ).rejects.toThrow('collides');
  });
});

import { newId } from '@woolie/shared/utils/id.util';
import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { seedTask, seedThread } from '../../common/test/seed.fixture.ts';
import { useTestDatabase } from '../../common/test/test-database.fixture.ts';
import { ConflictError, InvalidArgumentsError } from '../../common/utils/errors.ts';
import { lessonsTable } from '../../lessons/entities/lesson.entity.ts';
import { DrizzleLessonUnitOfWork } from '../../lessons/repositories/lesson-unit-of-work.repository.ts';
import { LessonService } from '../../lessons/services/lesson.service.ts';
import { SpaceRepository } from '../../spaces/repositories/space.repository.ts';
import { SpaceService } from '../../spaces/services/space.service.ts';
import { NoopTaskDispatcherService } from '../../tasks/services/noop-task-dispatcher.service.ts';
import { messagesTable } from '../entities/message.entity.ts';
import { DrizzleMailboxUnitOfWork } from '../repositories/mailbox-unit-of-work.repository.ts';
import { MailboxService } from './mailbox.service.ts';
import { ThreadService } from './thread.service.ts';

const db = useTestDatabase();
const lessons = new LessonService(new DrizzleLessonUnitOfWork(db));
const unitOfWork = new DrizzleMailboxUnitOfWork(db);
const threads = new ThreadService({
  unitOfWork,
  mailbox: new MailboxService(unitOfWork, new NoopTaskDispatcherService()),
  spaces: new SpaceService(new SpaceRepository(db)),
  lessons,
});

// Lesson names are global, so every test proposes under a fresh name.
function uniqueName(label: string): string {
  return `${label}-${newId('lesson').slice(4)}`;
}

async function setup() {
  const { threadId, userId } = await seedThread(db);
  const taskId = await seedTask(db, threadId);
  return { threadId, userId, taskId };
}

function proposeMemory(taskId: string, threadId: string, name: string, replaces?: string) {
  return lessons.propose({
    taskId,
    threadId,
    kind: 'memory',
    name,
    description: `About ${name}`,
    bodyText: `Body of ${name}`,
    replaces,
  });
}

function reply(threadId: string, userId: string, settlement: { approve?: string[]; reject?: string[] }) {
  return threads.reply({
    threadId,
    authorUserId: userId,
    channel: 'cli',
    bodyText: 'decision',
    approve: settlement.approve ?? [],
    reject: settlement.reject ?? [],
  });
}

async function lessonRow(id: string) {
  const [row] = await db.select().from(lessonsTable).where(eq(lessonsTable.id, id));
  return row;
}

describe('settling lessons through a human reply, against Postgres', () => {
  it('activates an approved lesson and records who decided it and why, in the same reply', async () => {
    const { threadId, userId, taskId } = await setup();
    const proposal = await proposeMemory(taskId, threadId, uniqueName('approved'));

    const message = await reply(threadId, userId, { approve: [proposal.id] });

    expect(await lessonRow(proposal.id)).toMatchObject({
      status: 'active',
      decidedByUserId: userId,
      resolutionMessageId: message.id,
    });
    expect((await lessons.active('memory')).map((lesson) => lesson.id)).toContain(proposal.id);
  });

  it('keeps a rejected lesson, so it is never proposed again unseen', async () => {
    const { threadId, userId, taskId } = await setup();
    const proposal = await proposeMemory(taskId, threadId, uniqueName('rejected'));

    await reply(threadId, userId, { reject: [proposal.id] });

    expect((await lessonRow(proposal.id))?.status).toBe('rejected');
    expect((await lessons.listLearned('rejected')).map((lesson) => lesson.id)).toContain(proposal.id);
  });

  it('refuses to settle a lesson proposed on another thread, and records nothing', async () => {
    const elsewhere = await setup();
    const proposal = await proposeMemory(elsewhere.taskId, elsewhere.threadId, uniqueName('foreign'));
    const { threadId, userId } = await setup();

    await expect(reply(threadId, userId, { approve: [proposal.id] })).rejects.toThrow(InvalidArgumentsError);

    expect((await lessonRow(proposal.id))?.status).toBe('proposed');
    expect(await db.select().from(messagesTable).where(eq(messagesTable.threadId, threadId))).toHaveLength(0);
  });

  it('lets exactly one of two concurrent replies settle the same proposal', async () => {
    const { threadId, userId, taskId } = await setup();
    const proposal = await proposeMemory(taskId, threadId, uniqueName('race'));

    const results = await Promise.allSettled([
      reply(threadId, userId, { approve: [proposal.id] }),
      reply(threadId, userId, { reject: [proposal.id] }),
    ]);

    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(['active', 'rejected']).toContain((await lessonRow(proposal.id))?.status);
  });

  it('supersedes the replaced version on approval and keeps it', async () => {
    const { threadId, userId, taskId } = await setup();
    const name = uniqueName('replaced');
    const original = await proposeMemory(taskId, threadId, name);
    await reply(threadId, userId, { approve: [original.id] });

    const revision = await proposeMemory(taskId, threadId, name, original.id);
    await reply(threadId, userId, { approve: [revision.id] });

    expect((await lessonRow(original.id))?.status).toBe('superseded');
    expect((await lessonRow(revision.id))?.status).toBe('active');
  });

  it('refuses a replacement whose target changed after it was proposed', async () => {
    const { threadId, userId, taskId } = await setup();
    const name = uniqueName('stale');
    const original = await proposeMemory(taskId, threadId, name);
    await reply(threadId, userId, { approve: [original.id] });
    const first = await proposeMemory(taskId, threadId, name, original.id);
    const second = await proposeMemory(taskId, threadId, name, original.id);
    await reply(threadId, userId, { approve: [first.id] });

    await expect(reply(threadId, userId, { approve: [second.id] })).rejects.toThrow(ConflictError);

    expect((await lessonRow(first.id))?.status).toBe('active');
    expect((await lessonRow(second.id))?.status).toBe('proposed');
  });

  it('refuses a learned lesson that would take a seed skill name', async () => {
    const seedName = uniqueName('seed');
    await db.insert(lessonsTable).values({
      id: newId('lesson'),
      kind: 'skill',
      name: seedName,
      description: 'A seed',
      bodyText: 'Seed body',
      status: 'active',
    });
    const { threadId, taskId } = await setup();

    await expect(
      lessons.propose({ taskId, threadId, kind: 'skill', name: seedName, description: 'x', bodyText: 'y' }),
    ).rejects.toThrow('seed skill');
  });

  it('leaves learned lessons alone when seeds are synced', async () => {
    const { threadId, userId, taskId } = await setup();
    const proposal = await proposeMemory(taskId, threadId, uniqueName('learned'));
    await reply(threadId, userId, { approve: [proposal.id] });

    await lessons.syncSeedSkills([]);

    expect((await lessonRow(proposal.id))?.status).toBe('active');
  });

  it('revises a pending draft in place: the old draft is withdrawn, kept, and has no decider', async () => {
    const { threadId, taskId } = await setup();
    const name = uniqueName('revised');
    const draft = await proposeMemory(taskId, threadId, name);
    const nextTask = await seedTask(db, threadId);

    const revision = await proposeMemory(nextTask, threadId, name, draft.id);

    expect(await lessonRow(draft.id)).toMatchObject({ status: 'withdrawn', decidedByUserId: null, decidedAt: null });
    expect((await lessonRow(revision.id))?.status).toBe('proposed');
    expect((await lessons.proposalsOnThread(threadId)).map((lesson) => lesson.status)).toEqual([
      'withdrawn',
      'proposed',
    ]);
  });

  it('carries the replaced active version over to a revision of a replacement draft', async () => {
    const { threadId, userId, taskId } = await setup();
    const name = uniqueName('revised-replacement');
    const original = await proposeMemory(taskId, threadId, name);
    await reply(threadId, userId, { approve: [original.id] });
    const draft = await proposeMemory(taskId, threadId, name, original.id);

    const revision = await proposeMemory(taskId, threadId, name, draft.id);
    await reply(threadId, userId, { approve: [revision.id] });

    expect((await lessonRow(original.id))?.status).toBe('superseded');
    expect((await lessonRow(draft.id))?.status).toBe('withdrawn');
    expect((await lessonRow(revision.id))?.status).toBe('active');
  });

  it('withdraws a draft without making anything take effect, and keeps it apart from a rejection', async () => {
    const { threadId, userId, taskId } = await setup();
    const withdrawn = await proposeMemory(taskId, threadId, uniqueName('withdrawn'));
    const rejected = await proposeMemory(taskId, threadId, uniqueName('rejected'));
    await reply(threadId, userId, { reject: [rejected.id] });

    const returned = await lessons.withdraw({ taskId, threadId, lessonId: withdrawn.id });

    expect(returned).toEqual(await lessonRow(withdrawn.id));
    expect(returned).toMatchObject({ status: 'withdrawn', decidedByUserId: null });
    expect(await lessonRow(rejected.id)).toMatchObject({ status: 'rejected', decidedByUserId: userId });
    expect((await lessons.listLearned('withdrawn')).map((lesson) => lesson.id)).toContain(withdrawn.id);
    expect((await lessons.active('memory')).map((lesson) => lesson.id)).not.toContain(withdrawn.id);
  });

  it('refuses to withdraw or revise a draft from another thread, and changes nothing', async () => {
    const elsewhere = await setup();
    const draft = await proposeMemory(elsewhere.taskId, elsewhere.threadId, uniqueName('foreign-draft'));
    const { threadId, taskId } = await setup();

    await expect(lessons.withdraw({ taskId, threadId, lessonId: draft.id })).rejects.toThrow(InvalidArgumentsError);
    await expect(proposeMemory(taskId, threadId, draft.name, draft.id)).rejects.toThrow(ConflictError);

    expect((await lessonRow(draft.id))?.status).toBe('proposed');
  });

  it('refuses to approve a withdrawn draft', async () => {
    const { threadId, userId, taskId } = await setup();
    const draft = await proposeMemory(taskId, threadId, uniqueName('approve-withdrawn'));
    await lessons.withdraw({ taskId, threadId, lessonId: draft.id });

    await expect(reply(threadId, userId, { approve: [draft.id] })).rejects.toThrow(ConflictError);

    expect((await lessonRow(draft.id))?.status).toBe('withdrawn');
  });

  it('lets exactly one of a concurrent approval and withdrawal win', async () => {
    const { threadId, userId, taskId } = await setup();
    const draft = await proposeMemory(taskId, threadId, uniqueName('race-withdraw'));

    const results = await Promise.allSettled([
      reply(threadId, userId, { approve: [draft.id] }),
      lessons.withdraw({ taskId, threadId, lessonId: draft.id }),
    ]);

    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(['active', 'withdrawn']).toContain((await lessonRow(draft.id))?.status);
  });

  it.each([
    ['an approved learned lesson without a decider', { status: 'active' as const, learned: true, decided: false }],
    ['a pending proposal that already names a decider', { status: 'proposed' as const, learned: true, decided: true }],
    ['a pending proposal that no turn made', { status: 'proposed' as const, learned: false, decided: false }],
    ['a withdrawn proposal that names a decider', { status: 'withdrawn' as const, learned: true, decided: true }],
    ['a withdrawn seed', { status: 'withdrawn' as const, learned: false, decided: false }],
  ])('the database rejects %s', async (_label, shape) => {
    const { userId, taskId } = await setup();
    const insert = db.insert(lessonsTable).values({
      id: newId('lesson'),
      kind: 'memory',
      name: uniqueName('shape'),
      description: 'x',
      bodyText: 'y',
      status: shape.status,
      proposedByTaskId: shape.learned ? taskId : null,
      decidedByUserId: shape.decided ? userId : null,
      decidedAt: shape.decided ? new Date() : null,
      resolutionMessageId: shape.decided ? 'msg_x' : null,
    });

    await expect(insert).rejects.toThrow();
  });
});

import { newId } from '@woolie/shared/utils/id.util';
import { eq } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';

import { seedHumanMessage, seedThread } from '../../common/test/seed.fixture.ts';
import { useTestDatabase } from '../../common/test/test-database.fixture.ts';
import { tasksTable } from '../../tasks/entities/task.entity.ts';
import type { TaskDispatcher } from '../../tasks/models/task-dispatcher.model.ts';
import { ABANDONED_TASK_AFTER_MS, ABANDONED_TASK_ERROR, FAILED_TURN_NOTICE } from '../constants/mailbox.constant.ts';
import { messagesTable } from '../entities/message.entity.ts';
import { threadsTable } from '../entities/thread.entity.ts';
import { DrizzleMailboxUnitOfWork } from '../repositories/mailbox-unit-of-work.repository.ts';
import { MailboxService } from './mailbox.service.ts';

const db = useTestDatabase();

function createService(now?: () => Date) {
  const dispatcher = { dispatch: vi.fn<TaskDispatcher['dispatch']>().mockResolvedValue() } satisfies TaskDispatcher;
  return { dispatcher, service: new MailboxService(new DrizzleMailboxUnitOfWork(db), dispatcher, now) };
}

async function activeTaskOf(threadId: string): Promise<string> {
  const [row] = await db.select().from(threadsTable).where(eq(threadsTable.id, threadId));
  if (!row?.activeTaskId) {
    throw new Error(`thread ${threadId} has no active task`);
  }
  return row.activeTaskId;
}

describe('MailboxService against Postgres', () => {
  it('starts exactly one turn when two steps race on the same thread', async () => {
    const { service, dispatcher } = createService();
    const { threadId, userId } = await seedThread(db);
    await seedHumanMessage(db, threadId, userId);

    const outcomes = await Promise.all([service.step(threadId), service.step(threadId)]);

    expect(outcomes.filter((outcome) => outcome.kind === 'started')).toHaveLength(1);
    expect(dispatcher.dispatch).toHaveBeenCalledTimes(1);
    expect(await db.select().from(tasksTable).where(eq(tasksTable.threadId, threadId))).toHaveLength(1);
  });

  it('queues messages that arrive mid-turn and starts the next turn on completion', async () => {
    const { service, dispatcher } = createService();
    const { threadId, userId } = await seedThread(db);
    const first = await seedHumanMessage(db, threadId, userId);
    await service.step(threadId);
    const firstTask = await activeTaskOf(threadId);

    const second = await seedHumanMessage(db, threadId, userId);
    await expect(service.step(threadId)).resolves.toMatchObject({ kind: 'busy' });

    await service.complete({ taskId: firstTask, status: 'succeeded' });

    const secondTask = await activeTaskOf(threadId);
    expect(secondTask).not.toBe(firstTask);
    expect(dispatcher.dispatch).toHaveBeenCalledTimes(2);
    const rows = await db.select().from(messagesTable).where(eq(messagesTable.threadId, threadId));
    expect(rows.find((row) => row.id === first)?.claimedByTaskId).toBe(firstTask);
    expect(rows.find((row) => row.id === second)?.claimedByTaskId).toBe(secondTask);
  });

  it('never wakes a thread for its own agent replies', async () => {
    const { service, dispatcher } = createService();
    const { threadId, userId } = await seedThread(db);
    await seedHumanMessage(db, threadId, userId);
    await service.step(threadId);
    const taskId = await activeTaskOf(threadId);
    await db
      .insert(messagesTable)
      .values({ id: newId('message'), threadId, authorKind: 'agent', authorTaskId: taskId, bodyText: 'done' });

    await service.complete({ taskId, status: 'succeeded' });

    expect(dispatcher.dispatch).toHaveBeenCalledTimes(1);
    const [thread] = await db.select().from(threadsTable).where(eq(threadsTable.id, threadId));
    expect(thread?.activeTaskId).toBeNull();
  });

  it('rejects a stale completion without touching the finished task', async () => {
    const { service } = createService();
    const { threadId, userId } = await seedThread(db);
    await seedHumanMessage(db, threadId, userId);
    await service.step(threadId);
    const taskId = await activeTaskOf(threadId);

    await service.complete({ taskId, status: 'succeeded' });
    await expect(service.complete({ taskId, status: 'failed' })).resolves.toEqual({ kind: 'stale' });

    const [task] = await db.select().from(tasksTable).where(eq(tasksTable.id, taskId));
    expect(task?.status).toBe('succeeded');
  });

  it('releases a thread held by an abandoned task when the next message arrives', async () => {
    const { service, dispatcher } = createService();
    const { threadId, userId } = await seedThread(db);
    await seedHumanMessage(db, threadId, userId);
    await service.step(threadId);
    const stuckTask = await activeTaskOf(threadId);
    await db.update(tasksTable).set({ status: 'running', startedAt: new Date() }).where(eq(tasksTable.id, stuckTask));

    const later = createService(() => new Date(Date.now() + ABANDONED_TASK_AFTER_MS + 60_000));
    const reply = await seedHumanMessage(db, threadId, userId);
    await expect(later.service.step(threadId)).resolves.toMatchObject({ kind: 'started', recoveredTaskId: stuckTask });

    const [stuck] = await db.select().from(tasksTable).where(eq(tasksTable.id, stuckTask));
    expect(stuck).toMatchObject({ status: 'failed', errorText: ABANDONED_TASK_ERROR });
    const freshTask = await activeTaskOf(threadId);
    expect(freshTask).not.toBe(stuckTask);
    expect(dispatcher.dispatch).toHaveBeenCalledTimes(1);
    expect(later.dispatcher.dispatch).toHaveBeenCalledWith(expect.objectContaining({ id: freshTask }));
    const rows = await db.select().from(messagesTable).where(eq(messagesTable.threadId, threadId));
    expect(rows.find((row) => row.id === reply)?.claimedByTaskId).toBe(freshTask);
    expect(rows.find((row) => row.authorKind === 'system')).toMatchObject({
      bodyText: FAILED_TURN_NOTICE,
      claimedByTaskId: stuckTask,
    });

    await expect(service.complete({ taskId: stuckTask, status: 'succeeded' })).resolves.toEqual({ kind: 'stale' });
  });

  it('keeps a thread busy while its task is within the worker timeout', async () => {
    const { service } = createService();
    const { threadId, userId } = await seedThread(db);
    await seedHumanMessage(db, threadId, userId);
    await service.step(threadId);
    const taskId = await activeTaskOf(threadId);

    await seedHumanMessage(db, threadId, userId);
    await expect(service.step(threadId)).resolves.toEqual({ kind: 'busy', activeTaskId: taskId });
  });
});

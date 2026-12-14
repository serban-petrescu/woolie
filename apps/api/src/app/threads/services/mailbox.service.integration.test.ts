import { newId, newRootThreadId } from '@woolie/shared/utils/id.util';
import { eq } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';

import { useTestDatabase } from '../../common/test/test-database.fixture.ts';
import { spacesTable } from '../../spaces/entities/space.entity.ts';
import { tasksTable } from '../../tasks/entities/task.entity.ts';
import type { TaskDispatcher } from '../../tasks/models/task-dispatcher.model.ts';
import { usersTable } from '../../users/entities/user.entity.ts';
import { messagesTable } from '../entities/message.entity.ts';
import { threadsTable } from '../entities/thread.entity.ts';
import { DrizzleMailboxUnitOfWork } from '../repositories/mailbox-unit-of-work.repository.ts';
import { MailboxService } from './mailbox.service.ts';

const db = useTestDatabase();

function createService() {
  const dispatcher = {
    dispatch: vi.fn<TaskDispatcher['dispatch']>().mockResolvedValue({ providerRunRef: 'run-1' }),
  } satisfies TaskDispatcher;
  return { dispatcher, service: new MailboxService(new DrizzleMailboxUnitOfWork(db), dispatcher) };
}

async function seedThread(): Promise<string> {
  const userId = newId('user');
  const spaceId = newId('space');
  const threadId = newRootThreadId();
  await db.insert(usersTable).values({ id: userId, cognitoSub: `sub-${userId}`, email: `${userId}@example.test` });
  await db.insert(spacesTable).values({ id: spaceId, slug: `slug-${spaceId}`, name: 'Test' });
  await db.insert(threadsTable).values({ id: threadId, spaceId, ownerUserId: userId });
  return threadId;
}

async function addUserMessage(threadId: string): Promise<string> {
  const id = newId('message');
  await db.insert(messagesTable).values({ id, threadId, role: 'user', bodyText: 'hi' });
  return id;
}

async function activeTaskOf(threadId: string): Promise<string | null> {
  const [row] = await db.select().from(threadsTable).where(eq(threadsTable.id, threadId));
  return row?.activeTaskId ?? null;
}

describe('MailboxService against Postgres', () => {
  it('starts exactly one turn when two steps race on the same thread', async () => {
    const { service, dispatcher } = createService();
    const threadId = await seedThread();
    await addUserMessage(threadId);

    const outcomes = await Promise.all([service.step(threadId), service.step(threadId)]);

    expect(outcomes.filter((outcome) => outcome.kind === 'started')).toHaveLength(1);
    expect(dispatcher.dispatch).toHaveBeenCalledTimes(1);
    const tasks = await db.select().from(tasksTable).where(eq(tasksTable.threadId, threadId));
    expect(tasks).toHaveLength(1);
  });

  it('queues messages that arrive mid-turn and starts the next turn on completion', async () => {
    const { service, dispatcher } = createService();
    const threadId = await seedThread();
    const first = await addUserMessage(threadId);
    await service.step(threadId);
    const firstTask = await activeTaskOf(threadId);

    const second = await addUserMessage(threadId);
    await expect(service.step(threadId)).resolves.toMatchObject({ kind: 'busy' });

    await service.complete({ taskId: firstTask ?? '', status: 'succeeded' });

    const secondTask = await activeTaskOf(threadId);
    expect(secondTask).not.toBe(firstTask);
    expect(dispatcher.dispatch).toHaveBeenCalledTimes(2);
    const rows = await db.select().from(messagesTable).where(eq(messagesTable.threadId, threadId));
    const firstRow = rows.find((row) => row.id === first);
    expect(firstRow?.taskId).toBe(firstTask);
    expect(firstRow?.ackedAt).toBeInstanceOf(Date);
    expect(rows.find((row) => row.id === second)).toMatchObject({ taskId: secondTask, ackedAt: null });
  });

  it('rejects a stale completion without touching the active turn', async () => {
    const { service } = createService();
    const threadId = await seedThread();
    await addUserMessage(threadId);
    await service.step(threadId);
    const taskId = await activeTaskOf(threadId);

    await service.complete({ taskId: taskId ?? '', status: 'succeeded' });
    await expect(service.complete({ taskId: taskId ?? '', status: 'failed' })).resolves.toEqual({ kind: 'stale' });

    const [task] = await db
      .select()
      .from(tasksTable)
      .where(eq(tasksTable.id, taskId ?? ''));
    expect(task?.status).toBe('succeeded');
  });
});

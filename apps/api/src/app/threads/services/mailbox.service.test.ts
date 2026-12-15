import { describe, expect, it, vi } from 'vitest';

import { createLessonRepositoryFake } from '../../lessons/utils/lesson-repository.fake.ts';
import type { TaskDispatcher } from '../../tasks/models/task-dispatcher.model.ts';
import type { TaskRepositoryPort } from '../../tasks/models/task-repository.model.ts';
import type { Task } from '../../tasks/models/task.model.ts';
import { ABANDONED_TASK_AFTER_MS, ABANDONED_TASK_ERROR, FAILED_TURN_NOTICE } from '../constants/mailbox.constant.ts';
import type { MailboxRepositories, MailboxUnitOfWork } from '../models/mailbox-unit-of-work.model.ts';
import type { MessageRepositoryPort } from '../models/message-repository.model.ts';
import type { Message } from '../models/message.model.ts';
import type { ThreadRepositoryPort } from '../models/thread-repository.model.ts';
import type { Thread } from '../models/thread.model.ts';
import { MailboxService } from './mailbox.service.ts';

const NOW = new Date('2026-12-14T10:00:00Z');
const TASK_ID = 'tsk_000000000001';

const thread: Thread = {
  id: 'k7m2p9x4q2',
  spaceId: 'spc_000000000001',
  ownerUserId: 'usr_000000000001',
  parentThreadId: null,
  originChannel: 'cli',
  title: '',
  activeTaskId: null,
  createdAt: NOW,
  lastActivityAt: NOW,
};

const pendingMessage: Message = {
  id: 'msg_000000000001',
  threadId: thread.id,
  authorKind: 'human',
  authorUserId: thread.ownerUserId,
  authorTaskId: null,
  sourceChannel: 'cli',
  bodyText: 'hello',
  claimedByTaskId: null,
  createdAt: NOW,
};

function taskFor(id: string): Task {
  return {
    id,
    threadId: thread.id,
    status: 'queued',
    errorText: null,
    providerRunId: null,
    startedAt: null,
    sessionKey: null,
    createdAt: NOW,
    finishedAt: null,
  };
}

function createFakes() {
  const threads = {
    insert: vi.fn<ThreadRepositoryPort['insert']>(),
    findById: vi.fn<ThreadRepositoryPort['findById']>().mockResolvedValue(thread),
    findByIdForUpdate: vi.fn<ThreadRepositoryPort['findByIdForUpdate']>().mockResolvedValue(thread),
    listRecent: vi.fn<ThreadRepositoryPort['listRecent']>(),
    setActiveTask: vi.fn<ThreadRepositoryPort['setActiveTask']>().mockResolvedValue(),
    releaseActiveTask: vi.fn<ThreadRepositoryPort['releaseActiveTask']>().mockResolvedValue(true),
    recordActivity: vi.fn<ThreadRepositoryPort['recordActivity']>().mockResolvedValue(),
  } satisfies ThreadRepositoryPort;
  const messages = {
    insert: vi
      .fn<MessageRepositoryPort['insert']>()
      .mockImplementation((message) => Promise.resolve({ ...pendingMessage, ...message })),
    listLatestByThread: vi.fn<MessageRepositoryPort['listLatestByThread']>(),
    countByThread: vi.fn<MessageRepositoryPort['countByThread']>(),
    listPending: vi.fn<MessageRepositoryPort['listPending']>().mockResolvedValue([pendingMessage]),
    claimForTask: vi.fn<MessageRepositoryPort['claimForTask']>().mockResolvedValue(),
    listClaimedBy: vi.fn<MessageRepositoryPort['listClaimedBy']>(),
    countAuthoredBy: vi.fn<MessageRepositoryPort['countAuthoredBy']>(),
  } satisfies MessageRepositoryPort;
  const tasks = {
    insert: vi.fn<TaskRepositoryPort['insert']>().mockImplementation((task) => Promise.resolve(taskFor(task.id))),
    findById: vi.fn<TaskRepositoryPort['findById']>().mockResolvedValue(taskFor(TASK_ID)),
    finish: vi.fn<TaskRepositoryPort['finish']>().mockResolvedValue(),
    recordProviderRun: vi.fn<TaskRepositoryPort['recordProviderRun']>(),
    claimStart: vi.fn<TaskRepositoryPort['claimStart']>(),
    recordSession: vi.fn<TaskRepositoryPort['recordSession']>(),
    findLatestSessionKey: vi.fn<TaskRepositoryPort['findLatestSessionKey']>(),
    listByThread: vi.fn<TaskRepositoryPort['listByThread']>().mockResolvedValue([]),
  } satisfies TaskRepositoryPort;
  const repositories: MailboxRepositories = { threads, messages, tasks, lessons: createLessonRepositoryFake() };
  const unitOfWork: MailboxUnitOfWork = { run: (work) => work(repositories) };
  const dispatcher = { dispatch: vi.fn<TaskDispatcher['dispatch']>().mockResolvedValue() } satisfies TaskDispatcher;
  return { threads, messages, tasks, dispatcher, service: new MailboxService(unitOfWork, dispatcher, () => NOW) };
}

describe('MailboxService.step', () => {
  it('claims the pending batch into a new task, then dispatches it', async () => {
    const { service, threads, messages, tasks, dispatcher } = createFakes();

    const outcome = await service.step(thread.id);

    expect(outcome.kind).toBe('started');
    const taskId = tasks.insert.mock.calls[0]?.[0].id;
    expect(messages.claimForTask).toHaveBeenCalledWith([pendingMessage.id], taskId);
    expect(threads.setActiveTask).toHaveBeenCalledWith(thread.id, taskId);
    expect(dispatcher.dispatch).toHaveBeenCalledWith(expect.objectContaining({ id: taskId }));
  });

  it('starts nothing while a turn is running', async () => {
    const { service, threads, tasks, dispatcher } = createFakes();
    threads.findByIdForUpdate.mockResolvedValue({ ...thread, activeTaskId: 'tsk_000000000009' });

    await expect(service.step(thread.id)).resolves.toEqual({ kind: 'busy', activeTaskId: 'tsk_000000000009' });
    expect(tasks.insert).not.toHaveBeenCalled();
    expect(dispatcher.dispatch).not.toHaveBeenCalled();
  });

  it('fails an abandoned active task, tells the thread, and starts a fresh turn', async () => {
    const { service, threads, messages, tasks, dispatcher } = createFakes();
    const stuck = 'tsk_000000000009';
    threads.findByIdForUpdate.mockResolvedValue({ ...thread, activeTaskId: stuck });
    tasks.findById.mockResolvedValue({
      ...taskFor(stuck),
      status: 'running',
      startedAt: new Date(NOW.getTime() - ABANDONED_TASK_AFTER_MS - 1),
    });

    const outcome = await service.step(thread.id);

    expect(outcome).toMatchObject({ kind: 'started' });
    expect(threads.releaseActiveTask).toHaveBeenCalledWith(thread.id, stuck);
    expect(tasks.finish).toHaveBeenCalledWith(stuck, 'failed', NOW, ABANDONED_TASK_ERROR);
    expect(messages.insert).toHaveBeenCalledWith(
      expect.objectContaining({ authorKind: 'system', bodyText: FAILED_TURN_NOTICE, claimedByTaskId: stuck }),
    );
    const taskId = tasks.insert.mock.calls[0]?.[0].id;
    expect(threads.setActiveTask).toHaveBeenCalledWith(thread.id, taskId);
    expect(dispatcher.dispatch).toHaveBeenCalledWith(expect.objectContaining({ id: taskId }));
  });

  it('leaves an active task alone while a worker may still be running it', async () => {
    const { service, threads, tasks } = createFakes();
    const active = 'tsk_000000000009';
    threads.findByIdForUpdate.mockResolvedValue({ ...thread, activeTaskId: active });
    tasks.findById.mockResolvedValue({
      ...taskFor(active),
      createdAt: new Date(NOW.getTime() - ABANDONED_TASK_AFTER_MS - 1),
      status: 'running',
      startedAt: new Date(NOW.getTime() - 60_000),
    });

    await expect(service.step(thread.id)).resolves.toEqual({ kind: 'busy', activeTaskId: active });
    expect(threads.releaseActiveTask).not.toHaveBeenCalled();
    expect(tasks.finish).not.toHaveBeenCalled();
    expect(tasks.insert).not.toHaveBeenCalled();
  });

  it('is a no-op on an empty mailbox', async () => {
    const { service, messages, tasks } = createFakes();
    messages.listPending.mockResolvedValue([]);

    await expect(service.step(thread.id)).resolves.toEqual({ kind: 'idle' });
    expect(tasks.insert).not.toHaveBeenCalled();
  });

  it('fails the task and tells the thread when dispatch fails', async () => {
    const { service, dispatcher, tasks, messages } = createFakes();
    dispatcher.dispatch.mockRejectedValue(new Error('github is down'));
    messages.listPending.mockResolvedValueOnce([pendingMessage]).mockResolvedValue([]);

    await service.step(thread.id);

    expect(tasks.finish).toHaveBeenCalledWith(expect.any(String), 'failed', NOW, expect.any(String));
    expect(messages.insert).toHaveBeenCalledWith(
      expect.objectContaining({ authorKind: 'system', bodyText: FAILED_TURN_NOTICE, claimedByTaskId: TASK_ID }),
    );
  });
});

describe('MailboxService.complete', () => {
  it('finishes the task, records activity, and steps the thread again', async () => {
    const { service, tasks, messages, threads } = createFakes();
    messages.listPending.mockResolvedValue([]);

    await expect(service.complete({ taskId: TASK_ID, status: 'succeeded' })).resolves.toEqual({
      kind: 'completed',
      threadId: thread.id,
    });
    expect(threads.releaseActiveTask).toHaveBeenCalledWith(thread.id, TASK_ID);
    expect(tasks.finish).toHaveBeenCalledWith(TASK_ID, 'succeeded', NOW, undefined);
    expect(threads.recordActivity).toHaveBeenCalledWith(thread.id, NOW);
    expect(threads.findByIdForUpdate).toHaveBeenCalledWith(thread.id);
  });

  it('ignores a completion from a task that is no longer active', async () => {
    const { service, tasks, threads } = createFakes();
    threads.releaseActiveTask.mockResolvedValue(false);

    await expect(service.complete({ taskId: TASK_ID, status: 'succeeded' })).resolves.toEqual({ kind: 'stale' });
    expect(tasks.finish).not.toHaveBeenCalled();
  });
});

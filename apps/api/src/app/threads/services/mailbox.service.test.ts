import { describe, expect, it, vi } from 'vitest';

import type { TaskDispatcher } from '../../tasks/models/task-dispatcher.model.ts';
import type { TaskRepositoryPort } from '../../tasks/models/task-repository.model.ts';
import type { Task } from '../../tasks/models/task.model.ts';
import { FAILED_TURN_NOTICE } from '../constants/mailbox.constant.ts';
import type { MailboxRepositories, MailboxUnitOfWork } from '../models/mailbox-unit-of-work.model.ts';
import type { MessageRepositoryPort } from '../models/message-repository.model.ts';
import type { Message } from '../models/message.model.ts';
import type { ThreadRepositoryPort } from '../models/thread-repository.model.ts';
import type { Thread } from '../models/thread.model.ts';
import { MailboxService } from './mailbox.service.ts';

const NOW = new Date('2026-12-14T10:00:00Z');

const thread: Thread = {
  id: 'k7m2p9x4q2',
  spaceId: 'spc_000000000001',
  ownerUserId: 'usr_000000000001',
  parentThreadId: null,
  threadType: null,
  unitRef: null,
  title: '',
  dedupKey: null,
  sessionS3Key: null,
  sessionGeneration: 0,
  activeTaskId: null,
  archivedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
};

const pendingMessage: Message = {
  id: 'msg_000000000001',
  threadId: thread.id,
  role: 'user',
  authorUserId: thread.ownerUserId,
  bodyText: 'hello',
  bodyS3Key: null,
  meta: {},
  taskId: null,
  deliverAt: NOW,
  ackedAt: null,
  createdAt: NOW,
};

function taskFor(id: string): Task {
  return {
    id,
    threadId: thread.id,
    spaceId: thread.spaceId,
    runtime: 'github_actions',
    status: 'queued',
    providerRunRef: null,
    errorText: null,
    startedAt: null,
    finishedAt: null,
    createdAt: NOW,
  };
}

function createFakes() {
  const threads = {
    insert: vi.fn<ThreadRepositoryPort['insert']>(),
    findById: vi.fn<ThreadRepositoryPort['findById']>().mockResolvedValue(thread),
    findByIdForUpdate: vi.fn<ThreadRepositoryPort['findByIdForUpdate']>().mockResolvedValue(thread),
    listByOwner: vi.fn<ThreadRepositoryPort['listByOwner']>(),
    setActiveTask: vi.fn<ThreadRepositoryPort['setActiveTask']>().mockResolvedValue(),
    releaseActiveTask: vi.fn<ThreadRepositoryPort['releaseActiveTask']>().mockResolvedValue(true),
    touch: vi.fn<ThreadRepositoryPort['touch']>().mockResolvedValue(),
  } satisfies ThreadRepositoryPort;
  const messages = {
    insert: vi
      .fn<MessageRepositoryPort['insert']>()
      .mockImplementation((m) => Promise.resolve({ ...pendingMessage, ...m })),
    listByThread: vi.fn<MessageRepositoryPort['listByThread']>(),
    listPending: vi.fn<MessageRepositoryPort['listPending']>().mockResolvedValue([pendingMessage]),
    claimForTask: vi.fn<MessageRepositoryPort['claimForTask']>().mockResolvedValue(),
    listByTask: vi.fn<MessageRepositoryPort['listByTask']>(),
    acknowledgeTask: vi.fn<MessageRepositoryPort['acknowledgeTask']>().mockResolvedValue(),
    countByTaskAndRole: vi.fn<MessageRepositoryPort['countByTaskAndRole']>(),
  } satisfies MessageRepositoryPort;
  const tasks = {
    insert: vi.fn<TaskRepositoryPort['insert']>().mockImplementation((t) => Promise.resolve(taskFor(t.id))),
    findById: vi.fn<TaskRepositoryPort['findById']>().mockResolvedValue(taskFor('tsk_000000000001')),
    setProviderRunRef: vi.fn<TaskRepositoryPort['setProviderRunRef']>().mockResolvedValue(),
    markRunning: vi.fn<TaskRepositoryPort['markRunning']>(),
    finish: vi.fn<TaskRepositoryPort['finish']>().mockResolvedValue(),
  } satisfies TaskRepositoryPort;
  const repositories: MailboxRepositories = { threads, messages, tasks };
  const unitOfWork: MailboxUnitOfWork = { run: (work) => work(repositories) };
  const dispatcher = {
    dispatch: vi.fn<TaskDispatcher['dispatch']>().mockResolvedValue({ providerRunRef: 'run-1' }),
  } satisfies TaskDispatcher;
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
    expect(tasks.setProviderRunRef).toHaveBeenCalledWith(taskId, 'run-1');
  });

  it('starts nothing while a turn is running', async () => {
    const { service, threads, tasks, dispatcher } = createFakes();
    threads.findByIdForUpdate.mockResolvedValue({ ...thread, activeTaskId: 'tsk_000000000009' });

    await expect(service.step(thread.id)).resolves.toEqual({ kind: 'busy', activeTaskId: 'tsk_000000000009' });
    expect(tasks.insert).not.toHaveBeenCalled();
    expect(dispatcher.dispatch).not.toHaveBeenCalled();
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
      expect.objectContaining({ role: 'system', bodyText: FAILED_TURN_NOTICE }),
    );
  });
});

describe('MailboxService.complete', () => {
  it('finishes the task, acknowledges its batch, and steps the thread again', async () => {
    const { service, tasks, messages, threads } = createFakes();
    messages.listPending.mockResolvedValue([]);

    await expect(service.complete({ taskId: 'tsk_000000000001', status: 'succeeded' })).resolves.toEqual({
      kind: 'completed',
      threadId: thread.id,
    });
    expect(threads.releaseActiveTask).toHaveBeenCalledWith(thread.id, 'tsk_000000000001');
    expect(tasks.finish).toHaveBeenCalledWith('tsk_000000000001', 'succeeded', NOW, undefined);
    expect(messages.acknowledgeTask).toHaveBeenCalledWith('tsk_000000000001', NOW);
    expect(threads.findByIdForUpdate).toHaveBeenCalledWith(thread.id);
  });

  it('ignores a completion from a task that is no longer active', async () => {
    const { service, tasks, threads } = createFakes();
    threads.releaseActiveTask.mockResolvedValue(false);

    await expect(service.complete({ taskId: 'tsk_000000000001', status: 'succeeded' })).resolves.toEqual({
      kind: 'stale',
    });
    expect(tasks.finish).not.toHaveBeenCalled();
  });
});

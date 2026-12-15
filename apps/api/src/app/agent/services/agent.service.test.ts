import { describe, expect, it, vi } from 'vitest';

import type { SecretReader } from '../../common/integrations/aws/secret-config.service.ts';
import type { GithubAppPort } from '../../common/integrations/github/github-app.service.ts';
import type { GithubOidcVerifier } from '../../common/integrations/github/github-oidc-verifier.service.ts';
import { LessonService } from '../../lessons/services/lesson.service.ts';
import { createLessonRepositoryFake } from '../../lessons/utils/lesson-repository.fake.ts';
import type { TaskRepositoryPort } from '../../tasks/models/task-repository.model.ts';
import type { Task } from '../../tasks/models/task.model.ts';
import type { MailboxRepositories, MailboxUnitOfWork } from '../../threads/models/mailbox-unit-of-work.model.ts';
import type { MessageRepositoryPort } from '../../threads/models/message-repository.model.ts';
import type { ThreadRepositoryPort } from '../../threads/models/thread-repository.model.ts';
import type { Thread } from '../../threads/models/thread.model.ts';
import type { MailboxService } from '../../threads/services/mailbox.service.ts';
import type { GithubOidcClaims } from '../models/github-oidc.model.ts';
import { sessionKeyFor } from '../utils/session-key.util.ts';
import { AgentService } from './agent.service.ts';
import { TaskTokenService } from './task-token.service.ts';

const NOW = new Date('2026-12-14T10:00:00Z');
const WORKER = {
  owner: 'serban',
  repository: 'woolie',
  repositoryId: '42',
  installationId: '7',
  workflow: 'woolie-worker.yml',
  ref: 'main',
  bot: { slug: 'woolie-dev', botUserId: '99' },
};
const VALID_CLAIMS: GithubOidcClaims = {
  repository_id: '42',
  run_id: '9001',
  workflow_ref: 'serban/woolie/.github/workflows/woolie-worker.yml@refs/heads/main',
  ref: 'refs/heads/main',
};
const thread: Thread = {
  id: 'k7m2p9x4q2',
  spaceId: 'spc_1',
  ownerUserId: 'usr_1',
  parentThreadId: null,
  originChannel: 'cli',
  title: '',
  activeTaskId: 'tsk_1',
  createdAt: NOW,
  lastActivityAt: NOW,
};
const task: Task = {
  id: 'tsk_1',
  threadId: thread.id,
  status: 'queued',
  errorText: null,
  providerRunId: '9001',
  startedAt: null,
  sessionKey: null,
  createdAt: NOW,
  finishedAt: null,
};

function createFakes() {
  const tasks = {
    insert: vi.fn<TaskRepositoryPort['insert']>(),
    findById: vi.fn<TaskRepositoryPort['findById']>().mockResolvedValue(task),
    finish: vi.fn<TaskRepositoryPort['finish']>(),
    recordProviderRun: vi.fn<TaskRepositoryPort['recordProviderRun']>(),
    claimStart: vi.fn<TaskRepositoryPort['claimStart']>().mockResolvedValue(true),
    recordSession: vi.fn<TaskRepositoryPort['recordSession']>().mockResolvedValue(),
    findLatestSessionKey: vi.fn<TaskRepositoryPort['findLatestSessionKey']>(),
    listByThread: vi.fn<TaskRepositoryPort['listByThread']>().mockResolvedValue([]),
  } satisfies TaskRepositoryPort;
  const threads = {
    insert: vi.fn<ThreadRepositoryPort['insert']>(),
    findById: vi.fn<ThreadRepositoryPort['findById']>().mockResolvedValue(thread),
    findByIdForUpdate: vi.fn<ThreadRepositoryPort['findByIdForUpdate']>(),
    listRecent: vi.fn<ThreadRepositoryPort['listRecent']>(),
    setActiveTask: vi.fn<ThreadRepositoryPort['setActiveTask']>(),
    releaseActiveTask: vi.fn<ThreadRepositoryPort['releaseActiveTask']>(),
    recordActivity: vi.fn<ThreadRepositoryPort['recordActivity']>().mockResolvedValue(),
  } satisfies ThreadRepositoryPort;
  const messages = {
    insert: vi.fn<MessageRepositoryPort['insert']>(),
    listLatestByThread: vi.fn<MessageRepositoryPort['listLatestByThread']>(),
    countByThread: vi.fn<MessageRepositoryPort['countByThread']>(),
    listPending: vi.fn<MessageRepositoryPort['listPending']>(),
    claimForTask: vi.fn<MessageRepositoryPort['claimForTask']>(),
    listClaimedBy: vi.fn<MessageRepositoryPort['listClaimedBy']>(),
    countAuthoredBy: vi.fn<MessageRepositoryPort['countAuthoredBy']>(),
  } satisfies MessageRepositoryPort;
  const lessons = createLessonRepositoryFake();
  const repositories: MailboxRepositories = { threads, messages, tasks, lessons };
  const unitOfWork: MailboxUnitOfWork = { run: (work) => work(repositories) };
  const secrets: SecretReader = {
    read: (_name, schema) => Promise.resolve(schema.parse({ signingKey: 's'.repeat(48) })),
  };
  const oidc = {
    verify: vi.fn<GithubOidcVerifier['verify']>().mockResolvedValue(VALID_CLAIMS),
  } satisfies GithubOidcVerifier;
  const github = {
    worker: vi.fn<GithubAppPort['worker']>().mockResolvedValue(WORKER),
    installationToken: vi.fn<GithubAppPort['installationToken']>(),
    dispatchWorkflow: vi.fn<GithubAppPort['dispatchWorkflow']>(),
  } satisfies GithubAppPort;
  const mailbox = { complete: vi.fn().mockResolvedValue({ kind: 'completed' }) };
  const sessions = { urlsFor: vi.fn(), downloadUrlFor: vi.fn().mockResolvedValue('https://s3.example/session') };
  const tokens = new TaskTokenService(secrets);
  const service = new AgentService({
    unitOfWork,
    mailbox: mailbox as unknown as MailboxService,
    tokens,
    oidc,
    github,
    sessions,
    logs: { write: vi.fn() },
    secrets,
    lessons: new LessonService({ run: (work) => work(lessons) }),
    threads: { show: vi.fn() },
    oidcAudience: 'woolie-test',
    now: () => NOW,
  });
  return { service, tasks, oidc, mailbox, tokens, sessions };
}

describe('AgentService.exchangeGithubOidc', () => {
  it('issues a task token to the run dispatched for the task, scoped to its thread and owner', async () => {
    const { service, tokens, tasks } = createFakes();

    const token = await service.exchangeGithubOidc(task.id, 'oidc-token');

    await expect(tokens.verify(token)).resolves.toEqual({
      taskId: task.id,
      threadId: thread.id,
      ownerUserId: thread.ownerUserId,
    });
    expect(tasks.claimStart).toHaveBeenCalledWith(task.id, NOW);
  });

  it.each([
    ['another repository', { repository_id: '43' }],
    ['another workflow', { workflow_ref: 'serban/woolie/.github/workflows/deploy-dev.yml@refs/heads/main' }],
    [
      'a workflow with the same name in another repository',
      { workflow_ref: 'mallory/woolie/.github/workflows/woolie-worker.yml@refs/heads/main' },
    ],
    ['another run of the right workflow', { run_id: '9002' }],
    [
      "another branch's copy of the workflow",
      {
        workflow_ref: 'serban/woolie/.github/workflows/woolie-worker.yml@refs/heads/feature',
        ref: 'refs/heads/feature',
      },
    ],
    ['a run whose ref differs from the workflow ref', { ref: 'refs/heads/feature' }],
  ])('refuses a token from %s', async (_label, override) => {
    const { service, oidc, tasks } = createFakes();
    oidc.verify.mockResolvedValue({ ...VALID_CLAIMS, ...override });

    await expect(service.exchangeGithubOidc(task.id, 'oidc-token')).rejects.toThrow();
    expect(tasks.claimStart).not.toHaveBeenCalled();
  });

  it('refuses a second exchange for the same task', async () => {
    const { service, tasks } = createFakes();
    tasks.claimStart.mockResolvedValue(false);

    await expect(service.exchangeGithubOidc(task.id, 'oidc-token')).rejects.toThrow('already started');
  });
});

describe('AgentService.complete', () => {
  const claims = { taskId: task.id, threadId: thread.id, ownerUserId: thread.ownerUserId };

  it('records the session the task uploaded, then completes the turn', async () => {
    const { service, tasks, mailbox } = createFakes();

    await service.complete(claims, { status: 'succeeded', sessionKey: sessionKeyFor(thread.id, task.id) });

    expect(tasks.recordSession).toHaveBeenCalledWith(task.id, sessionKeyFor(thread.id, task.id));
    expect(mailbox.complete).toHaveBeenCalledWith({ taskId: task.id, status: 'succeeded', errorText: undefined });
  });

  it("refuses to point the thread at another task's session", async () => {
    const { service, tasks, mailbox } = createFakes();

    await expect(
      service.complete(claims, { status: 'succeeded', sessionKey: sessionKeyFor('otherthread', 'tsk_other') }),
    ).rejects.toThrow('does not belong');
    expect(tasks.recordSession).not.toHaveBeenCalled();
    expect(mailbox.complete).not.toHaveBeenCalled();
  });
});

describe('AgentService.sessionUrl', () => {
  it('links to the session a turn recorded, on any thread', async () => {
    const { service, tasks, sessions } = createFakes();
    tasks.findById.mockResolvedValue({ ...task, id: 'tsk_other', sessionKey: 'sessions/otherthread/tsk_other.jsonl' });

    await expect(service.sessionUrl('tsk_other')).resolves.toBe('https://s3.example/session');
    expect(sessions.downloadUrlFor).toHaveBeenCalledWith('sessions/otherthread/tsk_other.jsonl');
  });

  it('refuses a task that saved no session', async () => {
    const { service, tasks, sessions } = createFakes();
    tasks.findById.mockResolvedValue({ ...task, sessionKey: null });

    await expect(service.sessionUrl(task.id)).rejects.toThrow('no saved session');
    expect(sessions.downloadUrlFor).not.toHaveBeenCalled();
  });
});

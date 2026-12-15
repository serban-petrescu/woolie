import { newId } from '@woolie/shared/utils/id.util';
import { describe, expect, it } from 'vitest';

import { seedHumanMessage, seedTask, seedThread } from '../../common/test/seed.fixture.ts';
import { useTestDatabase } from '../../common/test/test-database.fixture.ts';
import { DrizzleLessonUnitOfWork } from '../../lessons/repositories/lesson-unit-of-work.repository.ts';
import { LessonService } from '../../lessons/services/lesson.service.ts';
import { SpaceRepository } from '../../spaces/repositories/space.repository.ts';
import { SpaceService } from '../../spaces/services/space.service.ts';
import { TaskRepository } from '../../tasks/repositories/task.repository.ts';
import { NoopTaskDispatcherService } from '../../tasks/services/noop-task-dispatcher.service.ts';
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

// What a reflection on another thread can see: its messages, the lessons proposed there, and its turns in order.
describe('reading a finished thread, against Postgres', () => {
  it('returns its messages, proposals, and turns with their sessions', async () => {
    const { threadId, userId } = await seedThread(db);
    await seedHumanMessage(db, threadId, userId);
    const first = await seedTask(db, threadId);
    const second = await seedTask(db, threadId);
    await new TaskRepository(db).recordSession(first, `sessions/${threadId}/${first}.jsonl`);
    const proposal = await lessons.propose({
      taskId: second,
      threadId,
      kind: 'memory',
      name: `read-${newId('lesson').slice(4)}`,
      description: 'A fact',
      bodyText: 'Body',
    });

    const detail = await threads.show(threadId);
    const turns = await new TaskRepository(db).listByThread(threadId);

    expect(detail.messages).toHaveLength(1);
    expect(detail.proposals.map((lesson) => lesson.id)).toEqual([proposal.id]);
    expect(turns.map((task) => [task.id, task.sessionKey !== null])).toEqual([
      [first, true],
      [second, false],
    ]);
  });
});

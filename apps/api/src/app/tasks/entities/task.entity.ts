import { check, index, text, timestamp } from 'drizzle-orm/pg-core';

import { createdAtColumn, woolieSchema } from '../../common/entities/woolie-schema.entity.ts';
import { oneOf } from '../../common/utils/sql-check.util.ts';
import { threadsTable } from '../../threads/entities/thread.entity.ts';
import { TASK_STATUSES, type TaskStatus } from '../constants/task.constant.ts';

// One turn of the agent on a thread. Accountability flows through the thread to its owner.
export const tasksTable = woolieSchema.table(
  'core_tasks',
  {
    id: text('id').primaryKey(),
    threadId: text('thread_id')
      .notNull()
      .references(() => threadsTable.id),
    status: text('status').$type<TaskStatus>().notNull().default('queued'),
    errorText: text('error_text'),
    // The GitHub Actions run this task was dispatched as; the worker must prove it is that run.
    providerRunId: text('provider_run_id'),
    // Set when the worker exchanges its identity for a task token; a second exchange is refused.
    startedAt: timestamp('started_at', { withTimezone: true }),
    // The agent session snapshot this turn wrote; the next turn on the thread resumes from it.
    sessionKey: text('session_key'),
    createdAt: createdAtColumn(),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
  },
  (table) => [
    index('core_tasks_thread_created_idx').on(table.threadId, table.createdAt),
    check('core_tasks_status_check', oneOf(table.status, TASK_STATUSES)),
  ],
);

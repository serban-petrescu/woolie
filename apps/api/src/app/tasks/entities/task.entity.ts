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
    createdAt: createdAtColumn(),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
  },
  (table) => [
    index('core_tasks_thread_created_idx').on(table.threadId, table.createdAt),
    check('core_tasks_status_check', oneOf(table.status, TASK_STATUSES)),
  ],
);

import { index, text, timestamp } from 'drizzle-orm/pg-core';

import { createdAtColumn, woolieSchema } from '../../common/entities/woolie-schema.entity.ts';
import { spacesTable } from '../../spaces/entities/space.entity.ts';
import { threadsTable } from '../../threads/entities/thread.entity.ts';
import { TASK_RUNTIMES, TASK_STATUSES } from '../constants/task.constant.ts';

export const tasksTable = woolieSchema.table(
  'tasks',
  {
    id: text('id').primaryKey(),
    threadId: text('thread_id')
      .notNull()
      .references(() => threadsTable.id),
    spaceId: text('space_id')
      .notNull()
      .references(() => spacesTable.id),
    runtime: text('runtime', { enum: TASK_RUNTIMES }).notNull(),
    status: text('status', { enum: TASK_STATUSES }).notNull().default('queued'),
    // Identifies the provider run executing this task, e.g. a GitHub Actions run id.
    providerRunRef: text('provider_run_ref'),
    errorText: text('error_text'),
    startedAt: timestamp('started_at', { withTimezone: true }),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
    createdAt: createdAtColumn(),
  },
  (table) => [index('tasks_thread_created_idx').on(table.threadId, table.createdAt)],
);

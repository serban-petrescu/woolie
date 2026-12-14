import { check, index, text, timestamp } from 'drizzle-orm/pg-core';

import { createdAtColumn, woolieSchema } from '../../common/entities/woolie-schema.entity.ts';
import { oneOf } from '../../common/utils/sql-check.util.ts';
import { spacesTable } from '../../spaces/entities/space.entity.ts';
import { usersTable } from '../../users/entities/user.entity.ts';
import { CHANNELS, type Channel } from '../constants/thread.constant.ts';

export const threadsTable = woolieSchema.table(
  'core_threads',
  {
    // Opaque to the database; only id generation and permission matching read its shape.
    id: text('id').primaryKey(),
    spaceId: text('space_id')
      .notNull()
      .references(() => spacesTable.id),
    ownerUserId: text('owner_user_id')
      .notNull()
      .references(() => usersTable.id),
    parentThreadId: text('parent_thread_id'),
    originChannel: text('origin_channel').$type<Channel>().notNull(),
    title: text('title').notNull().default(''),
    // The only record of whether a turn is running: null means idle.
    activeTaskId: text('active_task_id'),
    createdAt: createdAtColumn(),
    lastActivityAt: timestamp('last_activity_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('core_threads_owner_activity_idx').on(table.ownerUserId, table.lastActivityAt),
    check('core_threads_origin_channel_check', oneOf(table.originChannel, CHANNELS)),
  ],
);

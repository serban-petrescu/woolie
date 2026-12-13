import { sql } from 'drizzle-orm';
import { type AnyPgColumn, index, integer, text, uniqueIndex } from 'drizzle-orm/pg-core';

import { createdAtColumn, updatedAtColumn, woolieSchema } from '../../common/entities/woolie-schema.entity.ts';
import { spacesTable } from '../../spaces/entities/space.entity.ts';
import { usersTable } from '../../users/entities/user.entity.ts';
import { THREAD_STATUSES } from '../constants/thread.constant.ts';

export const threadsTable = woolieSchema.table(
  'threads',
  {
    id: text('id').primaryKey(),
    spaceId: text('space_id')
      .notNull()
      .references(() => spacesTable.id),
    ownerUserId: text('owner_user_id')
      .notNull()
      .references(() => usersTable.id),
    parentThreadId: text('parent_thread_id').references((): AnyPgColumn => threadsTable.id),
    threadType: text('thread_type'),
    unitRef: text('unit_ref'),
    title: text('title').notNull().default(''),
    status: text('status', { enum: THREAD_STATUSES }).notNull().default('idle'),
    dedupKey: text('dedup_key'),
    sessionS3Key: text('session_s3_key'),
    sessionGeneration: integer('session_generation').notNull().default(0),
    activeTaskId: text('active_task_id'),
    createdAt: createdAtColumn(),
    updatedAt: updatedAtColumn(),
  },
  (table) => [
    uniqueIndex('threads_space_dedup_uidx')
      .on(table.spaceId, table.dedupKey)
      .where(sql`${table.dedupKey} IS NOT NULL`),
    index('threads_space_updated_idx').on(table.spaceId, table.updatedAt),
  ],
);

import { sql } from 'drizzle-orm';
import { index, jsonb, text, timestamp } from 'drizzle-orm/pg-core';

import { createdAtColumn, woolieSchema } from '../../common/entities/woolie-schema.entity.ts';
import { usersTable } from '../../users/entities/user.entity.ts';
import { MESSAGE_ROLES } from '../constants/thread.constant.ts';
import { threadsTable } from './thread.entity.ts';

export const messagesTable = woolieSchema.table(
  'messages',
  {
    id: text('id').primaryKey(),
    threadId: text('thread_id')
      .notNull()
      .references(() => threadsTable.id),
    role: text('role', { enum: MESSAGE_ROLES }).notNull(),
    authorUserId: text('author_user_id').references(() => usersTable.id),
    bodyText: text('body_text').notNull().default(''),
    bodyS3Key: text('body_s3_key'),
    meta: jsonb('meta_json').$type<Record<string, unknown>>().notNull().default({}),
    taskId: text('task_id'),
    deliverAt: timestamp('deliver_at', { withTimezone: true }).notNull().defaultNow(),
    ackedAt: timestamp('acked_at', { withTimezone: true }),
    createdAt: createdAtColumn(),
  },
  (table) => [
    index('messages_pending_mailbox_idx')
      .on(table.threadId, table.deliverAt)
      .where(sql`${table.taskId} IS NULL AND ${table.ackedAt} IS NULL`),
    index('messages_thread_created_idx').on(table.threadId, table.createdAt),
  ],
);

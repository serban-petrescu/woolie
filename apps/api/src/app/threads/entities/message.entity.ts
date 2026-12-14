import { sql } from 'drizzle-orm';
import { check, index, text } from 'drizzle-orm/pg-core';

import { createdAtColumn, woolieSchema } from '../../common/entities/woolie-schema.entity.ts';
import { oneOf } from '../../common/utils/sql-check.util.ts';
import { usersTable } from '../../users/entities/user.entity.ts';
import { AUTHOR_KINDS, type AuthorKind, CHANNELS, type Channel } from '../constants/thread.constant.ts';
import { threadsTable } from './thread.entity.ts';

// Append-only: messages are the evidence lessons are learned from, so they are never edited.
export const messagesTable = woolieSchema.table(
  'core_messages',
  {
    id: text('id').primaryKey(),
    threadId: text('thread_id')
      .notNull()
      .references(() => threadsTable.id),
    authorKind: text('author_kind').$type<AuthorKind>().notNull(),
    authorUserId: text('author_user_id').references(() => usersTable.id),
    // The turn that wrote an agent message.
    authorTaskId: text('author_task_id'),
    sourceChannel: text('source_channel').$type<Channel>(),
    bodyText: text('body_text').notNull(),
    // The turn that consumed this message from the mailbox; null while pending.
    claimedByTaskId: text('claimed_by_task_id'),
    createdAt: createdAtColumn(),
  },
  (table) => [
    index('core_messages_pending_idx')
      .on(table.threadId, table.createdAt)
      .where(sql`${table.claimedByTaskId} IS NULL AND ${table.authorKind} <> 'agent'`),
    index('core_messages_thread_created_idx').on(table.threadId, table.createdAt),
    check('core_messages_author_kind_check', oneOf(table.authorKind, AUTHOR_KINDS)),
    check(
      'core_messages_source_channel_check',
      sql`${table.sourceChannel} IS NULL OR ${oneOf(table.sourceChannel, CHANNELS)}`,
    ),
    // Every message names exactly the author its kind implies: a human, a turn, or nobody for the system.
    check(
      'core_messages_author_check',
      sql`(${table.authorKind} = 'human' AND ${table.authorUserId} IS NOT NULL AND ${table.authorTaskId} IS NULL)
        OR (${table.authorKind} = 'agent' AND ${table.authorUserId} IS NULL AND ${table.authorTaskId} IS NOT NULL)
        OR (${table.authorKind} = 'system' AND ${table.authorUserId} IS NULL)`,
    ),
    // Humans write through a channel; agent and system messages originate inside Woolie.
    check('core_messages_channel_check', sql`(${table.authorKind} = 'human') = (${table.sourceChannel} IS NOT NULL)`),
    // Woolie's own messages never enter its mailbox, so a reply can never wake its own thread.
    check('core_messages_claim_check', sql`${table.claimedByTaskId} IS NULL OR ${table.authorKind} <> 'agent'`),
  ],
);

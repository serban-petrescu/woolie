import { sql } from 'drizzle-orm';
import { type AnyPgColumn, index, integer, jsonb, pgSchema, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';

export const woolie = pgSchema('woolie');

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp('updated_at', { withTimezone: true }).notNull().defaultNow();

export const users = woolie.table(
  'users',
  {
    id: text('id').primaryKey(),
    cognitoSub: text('cognito_sub').notNull(),
    email: text('email').notNull(),
    displayName: text('display_name').notNull().default(''),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex('users_cognito_sub_uidx').on(t.cognitoSub), uniqueIndex('users_email_uidx').on(t.email)],
);

export const spaces = woolie.table(
  'spaces',
  {
    id: text('id').primaryKey(),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    description: text('description').notNull().default(''),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex('spaces_slug_uidx').on(t.slug)],
);

export const threads = woolie.table(
  'threads',
  {
    id: text('id').primaryKey(),
    spaceId: text('space_id')
      .notNull()
      .references(() => spaces.id),
    ownerUserId: text('owner_user_id')
      .notNull()
      .references(() => users.id),
    parentThreadId: text('parent_thread_id').references((): AnyPgColumn => threads.id),
    threadType: text('thread_type'),
    unitRef: text('unit_ref'),
    title: text('title').notNull().default(''),
    status: text('status', { enum: ['idle', 'running', 'waiting_human', 'archived'] })
      .notNull()
      .default('idle'),
    dedupKey: text('dedup_key'),
    sessionS3Key: text('session_s3_key'),
    sessionGeneration: integer('session_generation').notNull().default(0),
    activeTaskId: text('active_task_id'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex('threads_space_dedup_uidx')
      .on(t.spaceId, t.dedupKey)
      .where(sql`${t.dedupKey} IS NOT NULL`),
    index('threads_space_updated_idx').on(t.spaceId, t.updatedAt),
  ],
);

export const messages = woolie.table(
  'messages',
  {
    id: text('id').primaryKey(),
    threadId: text('thread_id')
      .notNull()
      .references(() => threads.id),
    role: text('role', { enum: ['user', 'assistant', 'system', 'event'] }).notNull(),
    authorUserId: text('author_user_id').references(() => users.id),
    bodyText: text('body_text').notNull().default(''),
    bodyS3Key: text('body_s3_key'),
    meta: jsonb('meta_json').notNull().default({}),
    taskId: text('task_id'),
    deliverAt: timestamp('deliver_at', { withTimezone: true }).notNull().defaultNow(),
    ackedAt: timestamp('acked_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index('messages_pending_mailbox_idx')
      .on(t.threadId, t.deliverAt)
      .where(sql`${t.taskId} IS NULL AND ${t.ackedAt} IS NULL`),
    index('messages_thread_created_idx').on(t.threadId, t.createdAt),
  ],
);

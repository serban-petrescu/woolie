import { sql } from 'drizzle-orm';
import { check, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';

import { createdAtColumn, woolieSchema } from '../../common/entities/woolie-schema.entity.ts';
import { oneOf } from '../../common/utils/sql-check.util.ts';
import { usersTable } from '../../users/entities/user.entity.ts';
import { LESSON_KINDS, LESSON_STATUSES, type LessonKind, type LessonStatus } from '../constants/lesson.constant.ts';

// One row per version of a lesson; every version of a lesson shares its name. A lesson no task proposed is a seed.
export const lessonsTable = woolieSchema.table(
  'core_lessons',
  {
    id: text('id').primaryKey(),
    kind: text('kind').$type<LessonKind>().notNull(),
    name: text('name').notNull(),
    // Pi shows a skill's description to the model to decide when to read it; for a memory it is the index title.
    description: text('description').notNull(),
    bodyText: text('body_text').notNull(),
    status: text('status').$type<LessonStatus>().notNull(),
    createdAt: createdAtColumn(),
    // The turn that proposed this version; null for seeds, which the repository owns.
    proposedByTaskId: text('proposed_by_task_id'),
    // The active version this one was proposed to replace; approval is fenced on it still being active.
    supersedesLessonId: text('supersedes_lesson_id'),
    decidedByUserId: text('decided_by_user_id').references(() => usersTable.id),
    decidedAt: timestamp('decided_at', { withTimezone: true }),
    // The human reply that approved or rejected it: the reason is in that message.
    resolutionMessageId: text('resolution_message_id'),
  },
  (table) => [
    // The agent must never see two versions of one lesson at once.
    uniqueIndex('core_lessons_active_name_uidx')
      .on(table.name)
      .where(sql`${table.status} = 'active'`),
    check('core_lessons_kind_check', oneOf(table.kind, LESSON_KINDS)),
    check('core_lessons_status_check', oneOf(table.status, LESSON_STATUSES)),
    // Only learned lessons go through proposal; a seed is never proposed or rejected.
    check(
      'core_lessons_seed_status_check',
      sql`${table.proposedByTaskId} IS NOT NULL OR ${table.status} IN ('active', 'superseded', 'retired')`,
    ),
    // A learned lesson is decided exactly when a human settled it; a pending or withdrawn proposal has no decider.
    check(
      'core_lessons_decision_check',
      sql`${table.proposedByTaskId} IS NULL
        OR (${table.status} IN ('proposed', 'withdrawn') AND ${table.decidedByUserId} IS NULL AND ${table.decidedAt} IS NULL AND ${table.resolutionMessageId} IS NULL)
        OR (${table.status} NOT IN ('proposed', 'withdrawn') AND ${table.decidedByUserId} IS NOT NULL AND ${table.decidedAt} IS NOT NULL AND ${table.resolutionMessageId} IS NOT NULL)`,
    ),
    check(
      'core_lessons_seed_decision_check',
      sql`${table.proposedByTaskId} IS NOT NULL OR (${table.decidedByUserId} IS NULL AND ${table.supersedesLessonId} IS NULL)`,
    ),
  ],
);

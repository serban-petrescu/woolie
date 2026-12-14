import { sql } from 'drizzle-orm';
import { check, text, uniqueIndex } from 'drizzle-orm/pg-core';

import { createdAtColumn, woolieSchema } from '../../common/entities/woolie-schema.entity.ts';
import { oneOf } from '../../common/utils/sql-check.util.ts';
import { LESSON_KINDS, LESSON_STATUSES, type LessonKind, type LessonStatus } from '../constants/lesson.constant.ts';

// One row per version of a lesson; every version of a lesson shares its name.
export const lessonsTable = woolieSchema.table(
  'core_lessons',
  {
    id: text('id').primaryKey(),
    kind: text('kind').$type<LessonKind>().notNull(),
    name: text('name').notNull(),
    // Pi shows the description to the model to decide when to read the body.
    description: text('description').notNull(),
    bodyText: text('body_text').notNull(),
    status: text('status').$type<LessonStatus>().notNull(),
    createdAt: createdAtColumn(),
  },
  (table) => [
    // The agent must never see two versions of one lesson at once.
    uniqueIndex('core_lessons_active_name_uidx')
      .on(table.name)
      .where(sql`${table.status} = 'active'`),
    check('core_lessons_kind_check', oneOf(table.kind, LESSON_KINDS)),
    check('core_lessons_status_check', oneOf(table.status, LESSON_STATUSES)),
  ],
);

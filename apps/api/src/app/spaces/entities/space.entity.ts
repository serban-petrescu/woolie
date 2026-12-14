import { text, uniqueIndex } from 'drizzle-orm/pg-core';

import { createdAtColumn, woolieSchema } from '../../common/entities/woolie-schema.entity.ts';
import { usersTable } from '../../users/entities/user.entity.ts';

// Every member of the household sees every space; the owner is the human accountable for it.
export const spacesTable = woolieSchema.table(
  'core_spaces',
  {
    id: text('id').primaryKey(),
    ownerUserId: text('owner_user_id')
      .notNull()
      .references(() => usersTable.id),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    description: text('description').notNull().default(''),
    createdAt: createdAtColumn(),
  },
  (table) => [uniqueIndex('core_spaces_slug_uidx').on(table.slug)],
);

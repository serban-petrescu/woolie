import { text, uniqueIndex } from 'drizzle-orm/pg-core';

import { createdAtColumn, updatedAtColumn, woolieSchema } from '../../common/entities/woolie-schema.entity.ts';

export const spacesTable = woolieSchema.table(
  'spaces',
  {
    id: text('id').primaryKey(),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    description: text('description').notNull().default(''),
    createdAt: createdAtColumn(),
    updatedAt: updatedAtColumn(),
  },
  (table) => [uniqueIndex('spaces_slug_uidx').on(table.slug)],
);

import { text, uniqueIndex } from 'drizzle-orm/pg-core';

import { woolieSchema } from '../../common/entities/woolie-schema.entity.ts';
import { usersTable } from './user.entity.ts';

// Personal data stays out of every other table; the rest of the system refers to people by id.
export const userPiiTable = woolieSchema.table(
  'core_user_pii',
  {
    userId: text('user_id')
      .primaryKey()
      .references(() => usersTable.id),
    email: text('email').notNull(),
    displayName: text('display_name').notNull().default(''),
  },
  (table) => [uniqueIndex('core_user_pii_email_uidx').on(table.email)],
);

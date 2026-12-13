import { text, uniqueIndex } from 'drizzle-orm/pg-core';

import { createdAtColumn, updatedAtColumn, woolieSchema } from '../../common/entities/woolie-schema.entity.ts';

export const usersTable = woolieSchema.table(
  'users',
  {
    id: text('id').primaryKey(),
    cognitoSub: text('cognito_sub').notNull(),
    email: text('email').notNull(),
    displayName: text('display_name').notNull().default(''),
    createdAt: createdAtColumn(),
    updatedAt: updatedAtColumn(),
  },
  (table) => [
    uniqueIndex('users_cognito_sub_uidx').on(table.cognitoSub),
    uniqueIndex('users_email_uidx').on(table.email),
  ],
);

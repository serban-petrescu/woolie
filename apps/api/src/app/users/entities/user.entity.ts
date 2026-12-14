import { text, uniqueIndex } from 'drizzle-orm/pg-core';

import { createdAtColumn, woolieSchema } from '../../common/entities/woolie-schema.entity.ts';

export const usersTable = woolieSchema.table(
  'core_users',
  {
    id: text('id').primaryKey(),
    cognitoSub: text('cognito_sub').notNull(),
    createdAt: createdAtColumn(),
  },
  (table) => [uniqueIndex('core_users_cognito_sub_uidx').on(table.cognitoSub)],
);

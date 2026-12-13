import { pgSchema, timestamp } from 'drizzle-orm/pg-core';

import { WOOLIE_SCHEMA } from '../constants/database.constant.ts';

export const woolieSchema = pgSchema(WOOLIE_SCHEMA);

export const createdAtColumn = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
export const updatedAtColumn = () => timestamp('updated_at', { withTimezone: true }).notNull().defaultNow();

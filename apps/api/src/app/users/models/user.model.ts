import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import type { z } from 'zod';

import { usersTable } from '../entities/user.entity.ts';

export const userSchema = createSelectSchema(usersTable);
export const newUserSchema = createInsertSchema(usersTable);

export type User = z.infer<typeof userSchema>;
export type NewUser = z.infer<typeof newUserSchema>;

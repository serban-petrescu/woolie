import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import type { z } from 'zod';

import { userPiiTable } from '../entities/user-pii.entity.ts';
import { usersTable } from '../entities/user.entity.ts';

export const userSchema = createSelectSchema(usersTable);
export const newUserSchema = createInsertSchema(usersTable);
export const userPiiSchema = createSelectSchema(userPiiTable);
export const newUserPiiSchema = createInsertSchema(userPiiTable);

export type User = z.infer<typeof userSchema>;
export type NewUser = z.infer<typeof newUserSchema>;
export type UserPii = z.infer<typeof userPiiSchema>;
export type NewUserPii = z.infer<typeof newUserPiiSchema>;

// The only shape that joins a user to their personal data; produced on purpose, never by default.
export interface UserProfile {
  user: User;
  pii: UserPii;
}

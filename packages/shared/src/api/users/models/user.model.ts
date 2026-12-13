import { z } from 'zod';

export const userResponseSchema = z.object({
  id: z.string(),
  email: z.email(),
  displayName: z.string(),
});

export const getCurrentUserResponseSchema = z.object({
  user: userResponseSchema,
});

export type UserResponse = z.infer<typeof userResponseSchema>;
export type GetCurrentUserResponse = z.infer<typeof getCurrentUserResponseSchema>;

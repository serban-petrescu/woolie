import { z } from 'zod';

export const identitySchema = z.object({
  sub: z.string(),
  email: z.email().toLowerCase(),
});

export type Identity = z.infer<typeof identitySchema>;

import { z } from 'zod';

export const authConfigResponseSchema = z.object({
  region: z.string(),
  cognitoDomain: z.url(),
  clientId: z.string(),
});

export type AuthConfigResponse = z.infer<typeof authConfigResponseSchema>;

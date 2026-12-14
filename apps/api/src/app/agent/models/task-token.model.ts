import { z } from 'zod';

// Everything the agent plane may act on is named in the token, so a worker can only touch its own task.
export const taskTokenClaimsSchema = z.object({
  taskId: z.string(),
  threadId: z.string(),
  ownerUserId: z.string(),
});

export type TaskTokenClaims = z.infer<typeof taskTokenClaimsSchema>;

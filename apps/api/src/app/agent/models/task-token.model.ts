import { z } from 'zod';

// Every write on the agent plane targets the task and thread named here, so a worker can only change its own turn.
// Reads span the household, as they do for every member.
export const taskTokenClaimsSchema = z.object({
  taskId: z.string(),
  threadId: z.string(),
  ownerUserId: z.string(),
});

export type TaskTokenClaims = z.infer<typeof taskTokenClaimsSchema>;

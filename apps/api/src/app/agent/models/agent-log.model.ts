import { z } from 'zod';

export const agentLogEventSchema = z.object({
  timestamp: z.number().int().nonnegative(),
  kind: z.string().max(64),
  data: z.record(z.string(), z.unknown()),
});

export type AgentLogEvent = z.infer<typeof agentLogEventSchema>;

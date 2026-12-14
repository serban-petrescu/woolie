import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

import { AUTHOR_KINDS, CHANNELS } from '../constants/thread.constant.ts';
import { messagesTable } from '../entities/message.entity.ts';

// The CHECK constraints and these refinements are built from the same constants.
const refinements = {
  authorKind: z.enum(AUTHOR_KINDS),
  sourceChannel: z.enum(CHANNELS).nullable(),
};

export const messageSchema = createSelectSchema(messagesTable, refinements);
export const newMessageSchema = createInsertSchema(messagesTable, {
  ...refinements,
  sourceChannel: refinements.sourceChannel.optional(),
});

export type Message = z.infer<typeof messageSchema>;
export type NewMessage = z.infer<typeof newMessageSchema>;

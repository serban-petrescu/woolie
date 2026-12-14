import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import type { z } from 'zod';

import { messagesTable } from '../entities/message.entity.ts';

export const messageSchema = createSelectSchema(messagesTable);
export const newMessageSchema = createInsertSchema(messagesTable);

export type Message = z.infer<typeof messageSchema>;
export type NewMessage = z.infer<typeof newMessageSchema>;
export type MessageRole = Message['role'];

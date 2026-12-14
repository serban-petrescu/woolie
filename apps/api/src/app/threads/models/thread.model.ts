import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

import { CHANNELS } from '../constants/thread.constant.ts';
import { threadsTable } from '../entities/thread.entity.ts';

const refinements = { originChannel: z.enum(CHANNELS) };

export const threadSchema = createSelectSchema(threadsTable, refinements);
export const newThreadSchema = createInsertSchema(threadsTable, refinements);

export type Thread = z.infer<typeof threadSchema>;
export type NewThread = z.infer<typeof newThreadSchema>;

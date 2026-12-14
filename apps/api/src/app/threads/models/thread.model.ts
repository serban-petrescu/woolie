import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import type { z } from 'zod';

import { threadsTable } from '../entities/thread.entity.ts';

export const threadSchema = createSelectSchema(threadsTable);
export const newThreadSchema = createInsertSchema(threadsTable);

export type Thread = z.infer<typeof threadSchema>;
export type NewThread = z.infer<typeof newThreadSchema>;

import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import type { z } from 'zod';

import { tasksTable } from '../entities/task.entity.ts';

export const taskSchema = createSelectSchema(tasksTable);
export const newTaskSchema = createInsertSchema(tasksTable);

export type Task = z.infer<typeof taskSchema>;
export type NewTask = z.infer<typeof newTaskSchema>;
export type TaskStatus = Task['status'];

import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

import { TASK_STATUSES } from '../constants/task.constant.ts';
import { tasksTable } from '../entities/task.entity.ts';

const refinements = { status: z.enum(TASK_STATUSES) };

export const taskSchema = createSelectSchema(tasksTable, refinements);
export const newTaskSchema = createInsertSchema(tasksTable, { status: refinements.status.optional() });

export type Task = z.infer<typeof taskSchema>;
export type NewTask = z.infer<typeof newTaskSchema>;
export type { TaskStatus } from '../constants/task.constant.ts';

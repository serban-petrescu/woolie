import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import type { z } from 'zod';

import { spacesTable } from '../entities/space.entity.ts';

export const spaceSchema = createSelectSchema(spacesTable);
export const newSpaceSchema = createInsertSchema(spacesTable);

export type Space = z.infer<typeof spaceSchema>;
export type NewSpace = z.infer<typeof newSpaceSchema>;

import type { Migration } from '../models/migration.model.ts';
import { migration as migration0 } from './0000-initial.migration.ts';
import { migration as migration1 } from './0001-task-runtime.migration.ts';

export const ALL_MIGRATIONS: readonly Migration[] = [migration0, migration1];

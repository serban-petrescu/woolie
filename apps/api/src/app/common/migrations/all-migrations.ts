import type { Migration } from '../models/migration.model.ts';
import { migration as migration0 } from './0000-initial.migration.ts';
import { migration as migration1 } from './0001-task-runtime.migration.ts';
import { migration as migration2 } from './0002-lessons.migration.ts';
import { migration as migration3 } from './0003-lesson-proposals.migration.ts';
import { migration as migration4 } from './0004-lesson-withdrawal.migration.ts';

export const ALL_MIGRATIONS: readonly Migration[] = [migration0, migration1, migration2, migration3, migration4];

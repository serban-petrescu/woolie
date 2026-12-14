import type { Migration } from '../models/migration.model.ts';
import { migration as migration0 } from './0000-initial.migration.ts';
import { migration as migration1 } from './0001-drop-thread-status.migration.ts';
import { migration as migration2 } from './0002-tasks-and-thread-archive.migration.ts';

export const ALL_MIGRATIONS: readonly Migration[] = [migration0, migration1, migration2];

import type { Migration } from '../models/migration.model.ts';
import { migration as migration0 } from './0000-initial.migration.ts';

export const ALL_MIGRATIONS: readonly Migration[] = [migration0];

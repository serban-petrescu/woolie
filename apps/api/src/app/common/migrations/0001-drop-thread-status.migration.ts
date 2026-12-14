import type { Migration } from '../models/migration.model.ts';

export const migration: Migration = {
  id: '0001-drop-thread-status',
  statements: ['ALTER TABLE "woolie"."threads" DROP COLUMN "status"'],
};

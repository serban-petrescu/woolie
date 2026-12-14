import type { Migration } from '../models/migration.model.ts';

export const migration: Migration = {
  id: '0001-task-runtime',
  statements: [
    'ALTER TABLE "woolie"."core_tasks" ADD COLUMN "provider_run_id" text',
    'ALTER TABLE "woolie"."core_tasks" ADD COLUMN "started_at" timestamp with time zone',
    'ALTER TABLE "woolie"."core_tasks" ADD COLUMN "session_key" text',
  ],
};

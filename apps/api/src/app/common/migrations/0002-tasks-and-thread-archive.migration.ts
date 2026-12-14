import type { Migration } from '../models/migration.model.ts';

export const migration: Migration = {
  id: '0002-tasks-and-thread-archive',
  statements: [
    'CREATE TABLE "woolie"."tasks" (\n\t"id" text PRIMARY KEY NOT NULL,\n\t"thread_id" text NOT NULL,\n\t"space_id" text NOT NULL,\n\t"runtime" text NOT NULL,\n\t"status" text DEFAULT \'queued\' NOT NULL,\n\t"provider_run_ref" text,\n\t"error_text" text,\n\t"started_at" timestamp with time zone,\n\t"finished_at" timestamp with time zone,\n\t"created_at" timestamp with time zone DEFAULT now() NOT NULL\n)',
    'ALTER TABLE "woolie"."threads" ADD COLUMN "archived_at" timestamp with time zone',
    'ALTER TABLE "woolie"."tasks" ADD CONSTRAINT "tasks_thread_id_threads_id_fk" FOREIGN KEY ("thread_id") REFERENCES "woolie"."threads"("id") ON DELETE NO ACTION ON UPDATE NO ACTION NOT VALID',
    'ALTER TABLE "woolie"."tasks" ADD CONSTRAINT "tasks_space_id_spaces_id_fk" FOREIGN KEY ("space_id") REFERENCES "woolie"."spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION NOT VALID',
    'CREATE INDEX ASYNC "tasks_thread_created_idx" ON "woolie"."tasks"("thread_id", "created_at")',
  ],
};

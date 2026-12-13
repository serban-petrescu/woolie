import type { Migration } from '../models/migration.model.ts';

export const migration: Migration = {
  id: '0000-initial',
  statements: [
    'CREATE SCHEMA "woolie"',
    'CREATE TABLE "woolie"."messages" (\n\t"id" text PRIMARY KEY NOT NULL,\n\t"thread_id" text NOT NULL,\n\t"role" text NOT NULL,\n\t"author_user_id" text,\n\t"body_text" text DEFAULT \'\' NOT NULL,\n\t"body_s3_key" text,\n\t"meta_json" jsonb DEFAULT \'{}\'::jsonb NOT NULL,\n\t"task_id" text,\n\t"deliver_at" timestamp with time zone DEFAULT now() NOT NULL,\n\t"acked_at" timestamp with time zone,\n\t"created_at" timestamp with time zone DEFAULT now() NOT NULL\n)',
    'CREATE TABLE "woolie"."spaces" (\n\t"id" text PRIMARY KEY NOT NULL,\n\t"slug" text NOT NULL,\n\t"name" text NOT NULL,\n\t"description" text DEFAULT \'\' NOT NULL,\n\t"created_at" timestamp with time zone DEFAULT now() NOT NULL,\n\t"updated_at" timestamp with time zone DEFAULT now() NOT NULL\n)',
    'CREATE TABLE "woolie"."threads" (\n\t"id" text PRIMARY KEY NOT NULL,\n\t"space_id" text NOT NULL,\n\t"owner_user_id" text NOT NULL,\n\t"parent_thread_id" text,\n\t"thread_type" text,\n\t"unit_ref" text,\n\t"title" text DEFAULT \'\' NOT NULL,\n\t"status" text DEFAULT \'idle\' NOT NULL,\n\t"dedup_key" text,\n\t"session_s3_key" text,\n\t"session_generation" integer DEFAULT 0 NOT NULL,\n\t"active_task_id" text,\n\t"created_at" timestamp with time zone DEFAULT now() NOT NULL,\n\t"updated_at" timestamp with time zone DEFAULT now() NOT NULL\n)',
    'CREATE TABLE "woolie"."users" (\n\t"id" text PRIMARY KEY NOT NULL,\n\t"cognito_sub" text NOT NULL,\n\t"email" text NOT NULL,\n\t"display_name" text DEFAULT \'\' NOT NULL,\n\t"created_at" timestamp with time zone DEFAULT now() NOT NULL,\n\t"updated_at" timestamp with time zone DEFAULT now() NOT NULL\n)',
    'ALTER TABLE "woolie"."messages" ADD CONSTRAINT "messages_thread_id_threads_id_fk" FOREIGN KEY ("thread_id") REFERENCES "woolie"."threads"("id") ON DELETE NO ACTION ON UPDATE NO ACTION NOT VALID',
    'ALTER TABLE "woolie"."messages" ADD CONSTRAINT "messages_author_user_id_users_id_fk" FOREIGN KEY ("author_user_id") REFERENCES "woolie"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION NOT VALID',
    'ALTER TABLE "woolie"."threads" ADD CONSTRAINT "threads_space_id_spaces_id_fk" FOREIGN KEY ("space_id") REFERENCES "woolie"."spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION NOT VALID',
    'ALTER TABLE "woolie"."threads" ADD CONSTRAINT "threads_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "woolie"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION NOT VALID',
    'ALTER TABLE "woolie"."threads" ADD CONSTRAINT "threads_parent_thread_id_threads_id_fk" FOREIGN KEY ("parent_thread_id") REFERENCES "woolie"."threads"("id") ON DELETE NO ACTION ON UPDATE NO ACTION NOT VALID',
    'CREATE INDEX ASYNC "messages_pending_mailbox_idx" ON "woolie"."messages"("thread_id", "deliver_at") WHERE "woolie"."messages"."task_id" IS NULL AND "woolie"."messages"."acked_at" IS NULL',
    'CREATE INDEX ASYNC "messages_thread_created_idx" ON "woolie"."messages"("thread_id", "created_at")',
    'CREATE UNIQUE INDEX ASYNC "spaces_slug_uidx" ON "woolie"."spaces"("slug")',
    'CREATE UNIQUE INDEX ASYNC "threads_space_dedup_uidx" ON "woolie"."threads"("space_id", "dedup_key") WHERE "woolie"."threads"."dedup_key" IS NOT NULL',
    'CREATE INDEX ASYNC "threads_space_updated_idx" ON "woolie"."threads"("space_id", "updated_at")',
    'CREATE UNIQUE INDEX ASYNC "users_cognito_sub_uidx" ON "woolie"."users"("cognito_sub")',
    'CREATE UNIQUE INDEX ASYNC "users_email_uidx" ON "woolie"."users"("email")',
  ],
};

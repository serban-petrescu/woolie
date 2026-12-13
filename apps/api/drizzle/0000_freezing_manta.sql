CREATE SCHEMA "woolie";
--> statement-breakpoint
CREATE TABLE "woolie"."messages" (
	"id" text PRIMARY KEY NOT NULL,
	"thread_id" text NOT NULL,
	"role" text NOT NULL,
	"author_user_id" text,
	"body_text" text DEFAULT '' NOT NULL,
	"body_s3_key" text,
	"meta_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"task_id" text,
	"deliver_at" timestamp with time zone DEFAULT now() NOT NULL,
	"acked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "woolie"."spaces" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "woolie"."threads" (
	"id" text PRIMARY KEY NOT NULL,
	"space_id" text NOT NULL,
	"owner_user_id" text NOT NULL,
	"parent_thread_id" text,
	"thread_type" text,
	"unit_ref" text,
	"title" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'idle' NOT NULL,
	"dedup_key" text,
	"session_s3_key" text,
	"session_generation" integer DEFAULT 0 NOT NULL,
	"active_task_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "woolie"."users" (
	"id" text PRIMARY KEY NOT NULL,
	"cognito_sub" text NOT NULL,
	"email" text NOT NULL,
	"display_name" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "woolie"."messages" ADD CONSTRAINT "messages_thread_id_threads_id_fk" FOREIGN KEY ("thread_id") REFERENCES "woolie"."threads"("id") ON DELETE NO ACTION ON UPDATE NO ACTION NOT VALID;
--> statement-breakpoint
ALTER TABLE "woolie"."messages" ADD CONSTRAINT "messages_author_user_id_users_id_fk" FOREIGN KEY ("author_user_id") REFERENCES "woolie"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION NOT VALID;
--> statement-breakpoint
ALTER TABLE "woolie"."threads" ADD CONSTRAINT "threads_space_id_spaces_id_fk" FOREIGN KEY ("space_id") REFERENCES "woolie"."spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION NOT VALID;
--> statement-breakpoint
ALTER TABLE "woolie"."threads" ADD CONSTRAINT "threads_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "woolie"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION NOT VALID;
--> statement-breakpoint
ALTER TABLE "woolie"."threads" ADD CONSTRAINT "threads_parent_thread_id_threads_id_fk" FOREIGN KEY ("parent_thread_id") REFERENCES "woolie"."threads"("id") ON DELETE NO ACTION ON UPDATE NO ACTION NOT VALID;
--> statement-breakpoint
CREATE INDEX ASYNC "messages_pending_mailbox_idx" ON "woolie"."messages"("thread_id", "deliver_at") WHERE "woolie"."messages"."task_id" IS NULL AND "woolie"."messages"."acked_at" IS NULL;
--> statement-breakpoint
CREATE INDEX ASYNC "messages_thread_created_idx" ON "woolie"."messages"("thread_id", "created_at");
--> statement-breakpoint
CREATE UNIQUE INDEX ASYNC "spaces_slug_uidx" ON "woolie"."spaces"("slug");
--> statement-breakpoint
CREATE UNIQUE INDEX ASYNC "threads_space_dedup_uidx" ON "woolie"."threads"("space_id", "dedup_key") WHERE "woolie"."threads"."dedup_key" IS NOT NULL;
--> statement-breakpoint
CREATE INDEX ASYNC "threads_space_updated_idx" ON "woolie"."threads"("space_id", "updated_at");
--> statement-breakpoint
CREATE UNIQUE INDEX ASYNC "users_cognito_sub_uidx" ON "woolie"."users"("cognito_sub");
--> statement-breakpoint
CREATE UNIQUE INDEX ASYNC "users_email_uidx" ON "woolie"."users"("email");

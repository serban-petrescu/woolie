import type { Migration } from '../models/migration.model.ts';

export const migration: Migration = {
  id: '0003-lesson-proposals',
  statements: [
    'ALTER TABLE "woolie"."core_lessons" DROP CONSTRAINT "core_lessons_kind_check"',
    'ALTER TABLE "woolie"."core_lessons" DROP CONSTRAINT "core_lessons_status_check"',
    'ALTER TABLE "woolie"."core_lessons" ADD COLUMN "proposed_by_task_id" text',
    'ALTER TABLE "woolie"."core_lessons" ADD COLUMN "supersedes_lesson_id" text',
    'ALTER TABLE "woolie"."core_lessons" ADD COLUMN "decided_by_user_id" text',
    'ALTER TABLE "woolie"."core_lessons" ADD COLUMN "decided_at" timestamp with time zone',
    'ALTER TABLE "woolie"."core_lessons" ADD COLUMN "resolution_message_id" text',
    'ALTER TABLE "woolie"."core_lessons" ADD CONSTRAINT "core_lessons_decided_by_user_id_core_users_id_fk" FOREIGN KEY ("decided_by_user_id") REFERENCES "woolie"."core_users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION NOT VALID',
    'ALTER TABLE "woolie"."core_lessons" ADD CONSTRAINT "core_lessons_seed_status_check" CHECK ("woolie"."core_lessons"."proposed_by_task_id" IS NOT NULL OR "woolie"."core_lessons"."status" IN (\'active\', \'superseded\', \'retired\')) NOT VALID',
    'ALTER TABLE "woolie"."core_lessons" ADD CONSTRAINT "core_lessons_decision_check" CHECK ("woolie"."core_lessons"."proposed_by_task_id" IS NULL OR ("woolie"."core_lessons"."status" = \'proposed\' AND "woolie"."core_lessons"."decided_by_user_id" IS NULL AND "woolie"."core_lessons"."decided_at" IS NULL AND "woolie"."core_lessons"."resolution_message_id" IS NULL) OR ("woolie"."core_lessons"."status" <> \'proposed\' AND "woolie"."core_lessons"."decided_by_user_id" IS NOT NULL AND "woolie"."core_lessons"."decided_at" IS NOT NULL AND "woolie"."core_lessons"."resolution_message_id" IS NOT NULL)) NOT VALID',
    'ALTER TABLE "woolie"."core_lessons" ADD CONSTRAINT "core_lessons_seed_decision_check" CHECK ("woolie"."core_lessons"."proposed_by_task_id" IS NOT NULL OR ("woolie"."core_lessons"."decided_by_user_id" IS NULL AND "woolie"."core_lessons"."supersedes_lesson_id" IS NULL)) NOT VALID',
    'ALTER TABLE "woolie"."core_lessons" ADD CONSTRAINT "core_lessons_kind_check" CHECK ("woolie"."core_lessons"."kind" IN (\'skill\', \'memory\')) NOT VALID',
    'ALTER TABLE "woolie"."core_lessons" ADD CONSTRAINT "core_lessons_status_check" CHECK ("woolie"."core_lessons"."status" IN (\'proposed\', \'active\', \'rejected\', \'superseded\', \'retired\')) NOT VALID',
  ],
};

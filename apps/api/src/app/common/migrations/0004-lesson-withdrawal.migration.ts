import type { Migration } from '../models/migration.model.ts';

export const migration: Migration = {
  id: '0004-lesson-withdrawal',
  statements: [
    'ALTER TABLE "woolie"."core_lessons" DROP CONSTRAINT "core_lessons_status_check"',
    'ALTER TABLE "woolie"."core_lessons" DROP CONSTRAINT "core_lessons_decision_check"',
    'ALTER TABLE "woolie"."core_lessons" ADD CONSTRAINT "core_lessons_status_check" CHECK ("woolie"."core_lessons"."status" IN (\'proposed\', \'active\', \'rejected\', \'withdrawn\', \'superseded\', \'retired\')) NOT VALID',
    'ALTER TABLE "woolie"."core_lessons" ADD CONSTRAINT "core_lessons_decision_check" CHECK ("woolie"."core_lessons"."proposed_by_task_id" IS NULL OR ("woolie"."core_lessons"."status" IN (\'proposed\', \'withdrawn\') AND "woolie"."core_lessons"."decided_by_user_id" IS NULL AND "woolie"."core_lessons"."decided_at" IS NULL AND "woolie"."core_lessons"."resolution_message_id" IS NULL) OR ("woolie"."core_lessons"."status" NOT IN (\'proposed\', \'withdrawn\') AND "woolie"."core_lessons"."decided_by_user_id" IS NOT NULL AND "woolie"."core_lessons"."decided_at" IS NOT NULL AND "woolie"."core_lessons"."resolution_message_id" IS NOT NULL)) NOT VALID',
  ],
};

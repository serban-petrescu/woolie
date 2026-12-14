import type { Migration } from '../models/migration.model.ts';

export const migration: Migration = {
  id: '0002-lessons',
  statements: [
    'CREATE TABLE "woolie"."core_lessons" (\n\t"id" text PRIMARY KEY NOT NULL,\n\t"kind" text NOT NULL,\n\t"name" text NOT NULL,\n\t"description" text NOT NULL,\n\t"body_text" text NOT NULL,\n\t"status" text NOT NULL,\n\t"created_at" timestamp with time zone DEFAULT now() NOT NULL,\n\tCONSTRAINT "core_lessons_kind_check" CHECK ("woolie"."core_lessons"."kind" IN (\'skill\')),\n\tCONSTRAINT "core_lessons_status_check" CHECK ("woolie"."core_lessons"."status" IN (\'active\', \'superseded\', \'retired\'))\n)',
    'CREATE UNIQUE INDEX ASYNC "core_lessons_active_name_uidx" ON "woolie"."core_lessons"("name") WHERE "woolie"."core_lessons"."status" = \'active\'',
  ],
};

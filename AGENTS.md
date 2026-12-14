# Agent guide

Read [docs/principles.md](docs/principles.md) first. Decisions live in [docs/itds/](docs/itds/).

- Package manager: pnpm. Use the root scripts: `pnpm check`, `pnpm fix`, `pnpm test`.
- TypeScript runs natively on Node 26 (type stripping). Use `.ts` import extensions and erasable syntax only (no enums, no namespaces, no parameter properties).
- Shared versions live in the `catalog:` of `pnpm-workspace.yaml`. Packages reference `catalog:`, never a literal version.
- Never commit secrets or private data. The repository is public.
- Comments explain why, never what.

## Code layout

Backend code lives in `apps/api/src/app/<module>/`, one folder per module, with one suffixed folder per stereotype:

- `entities/*.entity.ts`: Drizzle tables. Every table is re-exported from `common/entities/all-entities.ts`.
- `models/*.model.ts`: Zod schemas (entity schemas come from `drizzle-zod`, never by hand), types, and repository ports.
- `repositories/*.repository.ts`: classes that take the database in their constructor and implement a port.
- `services/*.service.ts`: business logic. Third-party and AWS clients are integration services under `common/integrations/<provider>/`.
- `routers/*.orpc-router.ts`: adapt a shared contract to service calls. No logic.
- `constants/*.constant.ts`, `utils/*.util.ts` (pure functions), `middleware/*.middleware.ts`.
- `entrypoints/*.lambda.ts` stay tiny; wiring lives in `entrypoints/containers/*.container.ts`.

The data model follows [the eleven principles](docs/itds/2026-12-14-the-data-model-follows-eleven-principles.md): module-prefixed tables (`core_`, `eng_`, ...), personal data only in `*_pii` tables, opaque ids with relationships as their own columns, no column before its feature, and `CHECK` constraints for allowed values.

Seed skills live in `apps/api/src/app/lessons/seeds/skills/<name>.md`; the migration runner syncs them into the database on every deploy, and the worker loads skills only from there.

API contracts and their request and response schemas live in `packages/shared/src/api/<module>/{contracts,models}`.

Configuration is a Zod environment model parsed once by `EnvironmentService`; nothing reads `process.env` directly. Secrets are fetched from SSM at runtime, never passed as values in environment variables.

Tests: `*.test.ts` are unit tests with typed fakes of ports. `*.integration.test.ts` run against Postgres 16 in Testcontainers (`pnpm test:integration`). Migrations are written in the DSQL dialect and checked with `pnpm check:migrations`; generate them with `pnpm --filter @woolie/api migration:generate --name <name>`.

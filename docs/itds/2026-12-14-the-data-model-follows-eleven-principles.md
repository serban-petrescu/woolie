# The data model follows eleven principles

## Decision

Every table, in Woolie and in every product built from this repository, follows these rules:

1. **Module prefix.** A table name starts with its module's prefix: `core_` for users, spaces, threads, messages, and tasks; `eng_` for engineering; one prefix per domain. Products register their own.
2. **Personal data in `*_pii` tables.** Structured personal data (email, names, phone, address, birth date, government ids) lives only in tables suffixed `_pii`, keyed by a foreign key to its owner. Everything else, Woolie included, works with ids and reads personal data only through dedicated methods. Free text such as message bodies is out of scope for this rule.
3. **Opaque ids.** The database treats every id as an opaque string. The application may shape ids (hierarchical thread ids are readable to models and match resource-pattern permissions), but relationships are always stored as their own columns, and only id generation and permission matching may read an id's shape. No SQL depends on it.
4. **One fact, one column.** Each fact is stored once as an atomic column. A composite or computed value is allowed only when derived from those columns. Nothing is copied across tables to save a join.
5. **No column before its feature.** A column ships in the change whose code reads or writes it. The design documents are logical models, not physical schemas.
6. **Values are enforced by the database.** Allowed values and cross-field rules are `CHECK` constraints built from the same TypeScript constants as the Zod schemas. Aurora DSQL has no Postgres enum types.
7. **Timestamps name what happened.** No generic `updated_at`, which nothing keeps honest without triggers; instead `last_activity_at`, `finished_at`, and similar, each set by the operation that causes it.
8. **Messages are append-only.** They are the evidence lessons are learned from.
9. **Foreign keys between live rows, plain ids for history.** Provenance and audit references keep the id without a foreign key so deleting the source never breaks the record.
10. **One deployment is one household.** Every member sees every space and thread and may write to any thread. Ownership records accountability, not access.
11. **The buck stops with a human.** Every space and thread has a non-null human owner. Every message has exactly one author: a human (by user id), the agent (by the task that wrote it), or the system. Everything the agent does traces through its task and thread to that owner.

## Why

A previous agent platform's tables grew to dozens of columns each, many guessed ahead of their feature and several copying facts that then drifted. Woolie can still be wiped, so the shape is set before production holds data. Prefixes keep domains legible as products multiply; the PII split limits how much personal data the agent ever loads; and the accountability chain keeps an autonomous agent's actions attributable.

## Alternatives

- **Postgres schemas per module instead of prefixes:** cleaner namespacing, but every query and grant has to name the schema, and drizzle-kit and DSQL tooling handle a single schema best.
- **PII columns on the main tables with column-level grants:** fewer joins, but one careless `SELECT *` reads everything, and column grants are easy to forget.
- **Path-encoded ids as the source of parentage:** cheaper subtree queries, but a computed key would become the only record of a relationship.

## Consequences

- `apps/api/src/app/common/entities/schema-conventions.test.ts` fails the build for a table without a registered prefix or a known PII column outside a `*_pii` table.
- Adding an allowed value (a new channel or status) means a migration that replaces the `CHECK` constraint.
- A separate database role without access to `*_pii` tables for agent-facing code is planned but not yet built.

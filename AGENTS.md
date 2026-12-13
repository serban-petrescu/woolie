# Agent guide

Read [docs/principles.md](docs/principles.md) first. Decisions live in [docs/itds/](docs/itds/).

- Package manager: pnpm. Use the root scripts: `pnpm check`, `pnpm fix`, `pnpm test`.
- TypeScript runs natively on Node 26 (type stripping). Use `.ts` import extensions and erasable syntax only (no enums, no namespaces, no parameter properties).
- Shared versions live in the `catalog:` of `pnpm-workspace.yaml`. Packages reference `catalog:`, never a literal version.
- Never commit secrets or private data. The repository is public.
- Comments explain why, never what.

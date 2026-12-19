# Skills live in the database and the repository seeds them

## Decision

Every skill the agent can load is a row in `core_lessons`. The worker receives the active skills from `GET /agent/v1/task`, writes them to a fresh directory each turn, and starts Pi with `noSkills: true` plus that directory, so nothing in the checkout (`.pi/skills`, `.agents/skills`) is ever loaded.

Seed skills are Markdown files in `apps/api/src/app/lessons/seeds/skills/<name>.md`, bundled into the migration runner. After migrations on every deploy, the runner syncs them: a new seed is inserted, a changed seed supersedes the active version, and a seed removed from the repository retires its active version. The repository owns seed skills; a change to one goes through a pull request.

Pi keeps the text of every skill the agent read in the session, and a later turn resumes that session. So before each turn the worker compares the last text the session read of each installed skill with the version installed now, and when one changed or was retired it tells the agent, ahead of the new messages, to read the current version again (or to stop following a retired one).

Each version is its own row. A version is never deleted, only moved from `active` to `superseded` or `retired`. A partial unique index allows at most one active version per name.

## Why

Learned skills will live in the database, because a skill learned from a personal thread can contain private facts that must never reach the public repository. One delivery path for every skill keeps the worker ignorant of where a skill came from, and keeps what the agent loads equal to what the database says is active.

## Alternatives

- **Seed skills read from the checkout, learned skills from the database:** two delivery mechanisms, and a checkout on another branch could change the agent's behaviour.
- **Seed once, then the database owns the skill:** learned edits could reach seed skills, but repository changes would never reach existing deployments, and the human-maintained baseline would drift out of review.
- **Rewriting the old skill text in the restored session:** the agent would see only current text, but Woolie would be editing Pi's transcript, which is the evidence reflection reads.
- **Skills only in git:** reviewable, but private lessons would leak into a public repository.

## Consequences

- Deploying a seed change takes effect on the next turn after the migration runner finishes, including on threads whose session already read the old version.
- `apps/worker/src/utils/stale-skill.util.test.ts` proves which earlier reads count as stale.
- Skills can no longer be added by committing a `SKILL.md` anywhere else in the repository.
- The seed sync touches only seed rows (those no task proposed), so learned lessons survive every deploy. How learned lessons are proposed and approved is in [a lesson becomes durable only through a human reply](./2026-12-15-a-lesson-becomes-durable-only-through-a-human-reply.md).
- `apps/api/src/app/lessons/utils/seed-skill.util.test.ts` fails the build if a seed file is not bundled or does not parse as a skill Pi would load.

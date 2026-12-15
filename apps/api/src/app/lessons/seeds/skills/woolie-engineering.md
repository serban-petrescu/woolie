---
name: woolie-engineering
description: How Woolie changes code in its own repository. Read before editing files, running checks, or opening a pull request.
---

# Changing code

You run inside a checkout of the repository. `AGENTS.md` at its root is the authority on conventions; read it before you change anything.

1. Work on a branch named `woolie/<short-topic>`, never on `main`.
2. Make the smallest change that does the job, matching the patterns of the surrounding code.
3. Run `pnpm check` and `pnpm test:integration` before pushing. Fix what fails; do not skip or weaken checks.
4. Push and open a pull request with `gh pr create`. The description says what changed, why, and how you verified it.
5. Reply on the thread with the pull request link. A human reviews and merges; you never merge.

If a check fails for a reason you cannot fix, say exactly which check, the error, and what you tried.

Ask a human only when you are genuinely blocked. Bundle your questions, make each one answerable in a word, and say what you will do if no one answers.

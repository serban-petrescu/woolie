# The code host is replaceable plumbing

## Decision

Woolie is AWS-centric. The code host (GitHub today) provides three things only: git hosting, CI compute for jobs that need a full Linux box, and a bot identity for repository writes. Threads, messages, memories, decisions, and secrets live in AWS. Integration with the code host sits behind narrow adapters so a move to another host replaces the adapters, not the platform.

Workflow files stay thin: they bootstrap a runtime and hand control to Woolie code. Logic lives in TypeScript that runs the same on any Linux runner.

## Why

The owner's data must stay in the owner's account. Coupling platform state to a code host's issues, comments, or workflow features makes that host a second source of truth and makes leaving it expensive.

## Alternatives

- **Threads as code-host issues, memory as repository files:** zero infrastructure on day one, but conversation and memory become public in a public repository, and every feature couples to one vendor.

## Consequences

- The bot identity is a GitHub App today. Its private key is a secret under the [secrets ITD](./2026-12-13-secrets-live-in-ssm-and-runtime-logs-in-cloudwatch.md).
- Deploy credentials for AWS come from the code host's OIDC federation, scoped so that only deploy jobs can assume them.

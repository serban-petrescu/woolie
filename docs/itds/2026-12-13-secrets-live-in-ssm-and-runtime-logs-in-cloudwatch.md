# Secrets live in SSM and runtime logs in CloudWatch

## Decision

Every secret is an SSM Parameter Store `SecureString` under `/woolie/<env>/`. No secret is stored in the code host, its CI settings, or a committed file. Runtimes fetch secrets at use time through the Woolie API or their own IAM role, never through CI-injected environment variables.

Runtimes stream their logs to CloudWatch Logs. CI logs carry only the deterministic bootstrap: checkout, install, authentication handshake, and the final exit status. Conversation content, model output, tool output, and secrets never reach CI logs. Runtime code never logs secrets or conversation bodies at all, even into CloudWatch.

## Why

The repository is public, so its CI logs are public. AWS is the only place we control access to, and it already holds every other piece of private state. One store per kind of state keeps rotation and auditing in a single place.

## Alternatives

- **Code host secrets (for example GitHub environment secrets):** simpler wiring, but the secret lives outside AWS and the runtime receives it as an environment variable that the agent's shell inherits.
- **Secrets Manager:** automatic rotation is not needed yet, and it costs per secret per month where SSM standard parameters are free.

## Consequences

- Every runtime needs a way to authenticate to AWS or to the Woolie API before it can read anything.
- Bootstrap failures in CI are visible publicly; anything after bootstrap is diagnosed from CloudWatch.

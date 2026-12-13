# Failed turns are not retried yet

Status: deferred. Woolie owns building the follow-up.

## Decision

Until this record is superseded, a failed or abandoned task is not retried or recovered automatically. A failed task posts a system message to its thread and releases its claimed messages. A task whose worker never completes keeps its thread busy until an operator intervenes.

## Why

The first slice exists to get a single turn working end to end. Retry budgets, lease expiry, and a recovery sweep are real work with their own failure modes, and they are a good early ticket for Woolie to build itself.

## Alternatives

- **Retry and lease recovery in the first slice:** delays the first working turn for a path that rarely fires at personal scale.

## Consequences

The intended follow-up, when built:

- A transient failure (gateway 5xx, runner loss) is retried within a small budget.
- A task past its lease is marked timed out when the next message arrives for its thread, and a low-frequency sweep covers threads that receive no further messages.

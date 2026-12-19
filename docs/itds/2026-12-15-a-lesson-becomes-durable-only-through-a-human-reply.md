# A lesson becomes durable only through a human reply

## Decision

A turn may only propose a lesson. `wai lesson propose` writes a `core_lessons` row with `status = 'proposed'`, the proposing task, and, for a revision, the active version it replaces. A proposal changes nothing the agent sees.

A turn may also take its own thread's drafts out of the human's queue. `wai lesson withdraw <id>` moves a pending proposal to `withdrawn`, and `wai lesson propose --replaces <id>` naming a pending proposal of the same thread revises it: the draft is withdrawn and the new proposal, with the same kind and name, replaces whatever the draft would have replaced. Both happen in one transaction. A withdrawn draft is kept and has no decider, which is what tells it apart from a draft a human rejected.

A human settles proposals inside a normal reply: `woolie reply <thread> --approve <id> --reject <id> -m "why"`. One transaction records the message and every decision it carries. Each settled lesson stores the deciding user, the time, and the reply as its reason. A proposal that is not named in a reply stays open.

Six rules hold regardless of what the agent does:

- **Only a human settles.** Settlement exists only on the human plane (`/v1`). A `CHECK` constraint requires every settled learned lesson to name its decider and the reply that settled it, and forbids a decider on a pending or withdrawn one. Withdrawing only ever moves `proposed` to `withdrawn`, so nothing a turn does makes a lesson take effect.
- **Settlement stays on its thread.** A reply can settle only proposals made by turns on the same thread.
- **One decision per proposal.** Settling and withdrawing are both fenced on the row still being `proposed`, so of two concurrent replies, or a reply and a withdrawal, exactly one wins.
- **Drafts stay with their thread.** A turn can withdraw or revise only proposals made on its own thread. A pending proposal of another thread cannot be replaced at all.
- **Replacement is fenced.** Approving a revision supersedes its target only if the target is still active. If someone replaced it first, the approval fails and nothing is recorded.
- **Seeds stay with the repository.** A learned lesson can neither replace a seed skill nor take a seed's name. The seed sync never touches learned lessons.

A lesson is a skill (a procedure Pi loads on demand) or a memory (a fact or preference). Active memories reach the agent as files, with their titles indexed in the system prompt. At most 60 memories may be active, so the index stays small enough to read every turn.

## Why

An agent that writes its own memory fills it with what it noticed, not what it was taught, and nobody reviews it. Coupling approval to the reply keeps the decision cheap for the human and makes the reply text the record of why. Fencing on the database row rather than on application state keeps concurrent replies and late revisions from silently overwriting each other.

## Alternatives

- **The agent writes lessons directly and a human prunes later:** fast, but unreviewed lessons shape every later turn until someone notices.
- **A separate approval command:** a second place to look, and the reason would live apart from the decision.
- **Recording who withdrew a draft and when:** a separate table would hold it, but no feature reads it yet, and the turn that withdraws a draft says why in its reply on the thread.
- **Reusing `rejected` for a withdrawn draft:** no new status, but the human could no longer tell their own decision from the agent's.
- **Storing the thread on the lesson:** simpler queries, but the thread is already reachable through the proposing task, and the copy could drift.
- **A byte budget for memory:** measures size rather than whether the content belongs in memory. A count bound on the index keeps the per-turn cost visible without pretending to judge content.

## Consequences

- Rejected and withdrawn lessons are kept, so later reflection can see what was already declined or set aside.
- Revising a lesson means proposing a replacement of its active version; a stale replacement must be proposed again. Revising a pending draft means proposing a replacement of the draft, which leaves only the current draft waiting.
- The agent learns about a decision on its next turn through the reply that carried it.
- `apps/api/src/app/threads/services/lesson-settlement.integration.test.ts` proves each rule against Postgres.

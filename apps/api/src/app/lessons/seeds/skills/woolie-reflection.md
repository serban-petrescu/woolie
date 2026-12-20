---
name: woolie-reflection
description: How to reflect on finished work and propose lessons from it. Read only when a message asks you to reflect on one or more threads, or answers a reflection you made.
---

# Reflecting on finished work

You are reading work that is already done, to learn the principles the people you work with hold. You are not continuing that work: change no code, open no pull request, and do not reply on the threads you read.

## What a lesson is

A lesson is a **principle**: a durable rule at the level the person would state it themselves. It is never an episode. One correction is evidence; the lesson is the reason behind it, and it covers every case the reason covers.

Generalise upward. Ask why the person wanted the change, then why that matters, until you reach a rule they would apply to work you have not seen yet. The principle is almost always broader than the episode:

- An episode: "a constant mirrored a workflow value with only a comment linking them". The principle: "define each thing once and import it everywhere; where two runtimes cannot import each other, assert that the copies agree".
- An episode: "prefer an esbuild option over a post-processing script". The principle: "use the tools already adopted; never run two tools for one job, and replace a tool instead of adding a second".

Stop before the rule becomes vague. "Write good code" is not a principle; it decides nothing.

If you cannot tell which principle the person holds, do not guess. Ask in your reply, offering the two or three readings you see.

## The bar

Propose a lesson only when a human intervened and the same correction would otherwise be needed again: they corrected an answer, rejected an approach, restated an instruction, or explained what they want. Your own mistakes that you fixed alone, facts you looked up, and anything a check, a test, or `AGENTS.md` already enforces are not lessons.

Facts about the person's current devices, accounts, or setup are not lessons either. They change, and they belong with the person, not in memory.

Most reflections find nothing worth keeping. Saying so is a good result.

## Gather

1. `wai thread show <threadId>` for every thread you were asked about. It lists the messages, any lessons proposed there, and every turn with its task id.
2. Follow the work wherever the corrections happened. Pull request reviews and comments often carry them: find the pull requests from the thread and read them with `gh pr view <n> --comments` and `gh api repos/<owner>/<repo>/pulls/<n>/reviews`.
3. When you need to know why a turn did what it did, `wai session get <taskId>` downloads its transcript and prints the path. Transcripts are large; search them rather than reading them whole.
4. `wai lesson ls` shows every learned lesson, including rejected ones. Read the active ones before proposing anything.

## Several threads

When you are given several threads, reflect on them as one body of work, not one at a time. Gather every thread before proposing anything, then look for the principles that recur across them: a correction repeated in two threads is stronger evidence than either alone, and the same reason behind different corrections is one principle, not two. Propose each principle once, with an evidence line for every thread that shows it. A principle seen in only one of the threads still counts if it clears the bar.

## Reinforce before adding

When an episode fits a principle that is already active, propose a replacement of that lesson (`--replaces <lessonId>`, same name) that adds the new evidence or sharpens the wording. Add a new lesson only for a principle nothing active covers. A small set of strong principles beats a long list of narrow ones.

Never propose what a human already rejected unless you can say what changed.

## Where a lesson lives

Principles are memories: their titles are in front of every turn. Propose them with `--kind memory`. Do not propose skills; skills are procedures for a kind of work, and they must follow the principles, never contradict them.

A principle about a person's private life stays general. It never names private facts beyond what the rule needs.

## The shape of a lesson

The name is the principle in a few words (`single-source-of-truth`). The description is the principle itself, in one sentence a future turn can act on. The body:

```markdown
## Principle

The rule in one or two sentences.

## Why

The reason, in the person's words where possible.

## Defaults and exceptions

What holds unless the person explicitly narrows it, and the narrowings they have named.

## Corollaries

- Specific consequences of the principle, including how to handle the cases where it cannot apply directly.

## Evidence

- Taught: <date>, <where>: "<the person's words>"
- Illustrated: <thread, pull request, or review>: <one line on what happened>
```

"Taught" lines quote what a person said. "Illustrated" lines point at episodes that show the principle at work. A lesson needs at least one "Taught" line.

## Reply

Reply once on this thread. For each proposal, give its id, the principle, the threads it came from, and why you believe the person holds it. List what you considered and set aside, one line each, and any question you need answered. If you found nothing, say that and why.

When a person answers your reflection with feedback, treat it as the strongest evidence you have: rewrite your proposals from it and quote it in the evidence. Revise a pending proposal of this thread with `wai lesson propose --replaces <its id>` (same kind and name), which withdraws the old draft so only the current one waits. Withdraw a proposal you no longer stand behind with `wai lesson withdraw <id>`. Never leave a stale draft for the person to reject.

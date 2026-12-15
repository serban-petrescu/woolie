---
name: woolie-reflection
description: How to reflect on finished work and propose lessons from it. Read only when a message asks you to reflect on one or more threads.
---

# Reflecting on finished work

You are reading work that is already done, to find what a human had to teach you during it. You are not continuing that work: change no code, open no pull request, and do not reply on the threads you read.

## The bar

Propose a lesson only when a human intervened and the same correction would otherwise be needed again: they corrected an answer, rejected an approach, restated an instruction, or explained how they want something done. Your own mistakes that you fixed alone, facts you looked up, and anything a check, test, or `AGENTS.md` already enforces are not lessons.

Most reflections find nothing worth keeping. Saying so is a good result, not a failure.

## Gather

1. `wai thread show <threadId>` for every thread you were asked about. It lists the messages, any lessons proposed there, and every turn with its task id.
2. Follow the work wherever the corrections happened. Pull request reviews and comments often carry them: find the pull requests from the thread and read them with `gh pr view <n> --comments` and `gh api repos/<owner>/<repo>/pulls/<n>/reviews`.
3. When you need to know why a turn did what it did, `wai session get <taskId>` downloads its transcript and prints the path. Transcripts are large; search them rather than reading them whole.
4. `wai lesson ls` shows every learned lesson, including rejected ones. Never propose what is already active or what a human already rejected, unless you can say what changed.

## Decide where each lesson lives

- **Skill:** an ordered procedure for a kind of work ("when doing X, do A, then B"). Its description says when it applies.
- **Memory:** a fact or preference that holds across work ("Serban wants the verdict first"). Its description is the fact itself, in one line.
- **Neither:** anything a deterministic check could enforce belongs in a check. Say so in your reply instead of proposing a lesson.

A lesson about a person or a private matter is always a memory. Skills describe how to work, never private facts.

## Propose

Use `wai lesson propose --kind <skill|memory> --name <name> --description "<one line>"`, with the body on stdin. To change an active learned lesson, propose its replacement with `--replaces <lessonId>` and the same name.

Write each lesson so a future turn can apply it without this context: the rule first, then one sentence on what taught it. Keep it short; a lesson that needs a page is several lessons or belongs in a skill.

## Reply

Reply once on this thread. For each proposal, give its id, the rule, and the evidence (a quote and where it came from). List what you considered and rejected, in a line each. If you found nothing, say that and why.

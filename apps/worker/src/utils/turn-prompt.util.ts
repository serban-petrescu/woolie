import type { TurnBatch } from '../models/turn.model.ts';
import type { StaleSkill } from './stale-skill.util.ts';

// Names authors by id only: people's names and emails never enter the agent's context.
export function buildTurnPrompt(batch: TurnBatch, staleSkills: readonly StaleSkill[] = []): string {
  const messages = batch.map((message) => {
    const author = message.authorKind === 'human' ? `human ${message.authorUserId ?? 'unknown'}` : message.authorKind;
    return `<message author="${author}" at="${message.createdAt}">\n${message.bodyText}\n</message>`;
  });
  return [
    ...staleSkillNotice(staleSkills),
    'New messages arrived on this thread:',
    ...messages,
    'Answer the people who wrote to you with `wai reply` (pipe the text through stdin or use --file).',
  ].join('\n\n');
}

// Said before the messages, so the agent re-reads a changed skill before it acts on the old text in its history.
function staleSkillNotice(staleSkills: readonly StaleSkill[]): string[] {
  if (staleSkills.length === 0) {
    return [];
  }
  const lines = staleSkills.map((skill) =>
    skill.path
      ? `- ${skill.name} changed: read ${skill.path} again before you rely on it.`
      : `- ${skill.name} is no longer available: stop following it.`,
  );
  return [
    ['Skills you read on an earlier turn have changed since. What you read then is out of date:', ...lines].join('\n'),
  ];
}

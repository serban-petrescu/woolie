import type { TurnBatch } from '../models/turn.model.ts';

// Names authors by id only: people's names and emails never enter the agent's context.
export function buildTurnPrompt(batch: TurnBatch): string {
  const messages = batch.map((message) => {
    const author = message.authorKind === 'human' ? `human ${message.authorUserId ?? 'unknown'}` : message.authorKind;
    return `<message author="${author}" at="${message.createdAt}">\n${message.bodyText}\n</message>`;
  });
  return [
    'New messages arrived on this thread:',
    ...messages,
    'Answer the people who wrote to you with `wai reply` (pipe the text through stdin or use --file).',
  ].join('\n\n');
}

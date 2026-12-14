import type { MessageResponse, ThreadDetailResponse } from '@woolie/shared/api/threads/models/thread.model';

const AUTHOR_LABELS: Record<MessageResponse['authorKind'], string> = {
  human: 'household member',
  agent: 'woolie',
  system: 'system',
};

// Names are not resolved: transcripts identify people by id, and only the viewer is shown as "you".
export function formatMessage(message: MessageResponse, viewerUserId: string): string {
  const time = message.createdAt.slice(0, 16).replace('T', ' ');
  const author = message.authorUserId === viewerUserId ? 'you' : AUTHOR_LABELS[message.authorKind];
  return `[${time}] ${author}:\n${message.bodyText}`;
}

export function formatThreadDetail({ thread, messages }: ThreadDetailResponse, viewerUserId: string): string {
  const header = `${thread.id}${thread.title ? `  ${thread.title}` : ''}${thread.busy ? '  (woolie is working)' : ''}`;
  return [header, ...messages.map((message) => formatMessage(message, viewerUserId))].join('\n\n');
}

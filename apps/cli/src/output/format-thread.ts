import type { MessageResponse, ThreadDetailResponse } from '@woolie/shared/api/threads/models/thread.model';

const ROLE_LABELS: Record<MessageResponse['role'], string> = {
  user: 'you',
  assistant: 'woolie',
  system: 'system',
  event: 'event',
};

export function formatMessage(message: MessageResponse): string {
  const time = message.createdAt.slice(0, 16).replace('T', ' ');
  return `[${time}] ${ROLE_LABELS[message.role]}:\n${message.bodyText}`;
}

export function formatThreadDetail({ thread, messages }: ThreadDetailResponse): string {
  const header = `${thread.id}${thread.title ? `  ${thread.title}` : ''}${thread.busy ? '  (woolie is working)' : ''}`;
  return [header, ...messages.map(formatMessage)].join('\n\n');
}

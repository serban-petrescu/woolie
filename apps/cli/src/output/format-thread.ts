import type { LessonResponse } from '@woolie/shared/api/lessons/models/lesson.model';
import type { MessageResponse, ThreadDetailResponse } from '@woolie/shared/api/threads/models/thread.model';

import { toTerminalSafeText } from './terminal-text.util.ts';

const AUTHOR_LABELS: Record<MessageResponse['authorKind'], string> = {
  human: 'household member',
  agent: 'woolie',
  system: 'system',
};

// Names are not resolved: transcripts identify people by id, and only the viewer is shown as "you".
export function formatMessage(message: MessageResponse, viewerUserId: string): string {
  const time = message.createdAt.slice(0, 16).replace('T', ' ');
  const author = message.authorUserId === viewerUserId ? 'you' : AUTHOR_LABELS[message.authorKind];
  return `[${time}] ${author}:\n${toTerminalSafeText(message.bodyText)}`;
}

// The full body is shown because approving a lesson stores exactly this text.
export function formatProposal(lesson: LessonResponse): string {
  const replaces = lesson.supersedesLessonId ? `, replaces ${lesson.supersedesLessonId}` : '';
  return [
    `${lesson.id}  ${lesson.kind} ${lesson.name}  (${lesson.status}${replaces})`,
    `description: ${toTerminalSafeText(lesson.description)}`,
    toTerminalSafeText(lesson.body),
  ].join('\n');
}

export function formatThreadDetail(
  { thread, messages, truncated, proposals }: ThreadDetailResponse,
  viewerUserId: string,
): string {
  const header = `${thread.id}${thread.title ? `  ${toTerminalSafeText(thread.title)}` : ''}${thread.busy ? '  (woolie is working)' : ''}`;
  const sections = [header];
  if (truncated) {
    sections.push('(older messages not shown)');
  }
  sections.push(...messages.map((message) => formatMessage(message, viewerUserId)));
  if (proposals.length > 0) {
    sections.push(
      `Proposed lessons (settle with \`woolie reply ${thread.id} --approve <id> --reject <id> -m "why"\`):`,
      ...proposals.map(formatProposal),
    );
  }
  return sections.join('\n\n');
}

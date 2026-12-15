import type {
  MessageResponse,
  ThreadDetailResponse,
  ThreadResponse,
} from '@woolie/shared/api/threads/models/thread.model';

import { toLessonResponse } from '../../lessons/utils/lesson-response.util.ts';
import type { Message } from '../models/message.model.ts';
import type { ThreadWithMessages } from '../models/thread-view.model.ts';
import type { Thread } from '../models/thread.model.ts';

export function toThreadResponse(thread: Thread): ThreadResponse {
  return {
    id: thread.id,
    spaceId: thread.spaceId,
    ownerUserId: thread.ownerUserId,
    title: thread.title,
    busy: thread.activeTaskId !== null,
    createdAt: thread.createdAt.toISOString(),
    lastActivityAt: thread.lastActivityAt.toISOString(),
  };
}

export function toMessageResponse(message: Message): MessageResponse {
  return {
    id: message.id,
    authorKind: message.authorKind,
    authorUserId: message.authorUserId,
    bodyText: message.bodyText,
    createdAt: message.createdAt.toISOString(),
  };
}

export function toThreadDetailResponse({
  thread,
  messages,
  truncated,
  proposals,
}: ThreadWithMessages): ThreadDetailResponse {
  return {
    thread: toThreadResponse(thread),
    messages: messages.map(toMessageResponse),
    truncated,
    proposals: proposals.map(toLessonResponse),
  };
}

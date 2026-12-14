import type {
  MessageResponse,
  ThreadDetailResponse,
  ThreadResponse,
} from '@woolie/shared/api/threads/models/thread.model';

import type { Message } from '../models/message.model.ts';
import type { ThreadWithMessages } from '../models/thread-view.model.ts';
import type { Thread } from '../models/thread.model.ts';

export function toThreadResponse(thread: Thread): ThreadResponse {
  return {
    id: thread.id,
    spaceId: thread.spaceId,
    title: thread.title,
    busy: thread.activeTaskId !== null,
    createdAt: thread.createdAt.toISOString(),
    updatedAt: thread.updatedAt.toISOString(),
  };
}

export function toMessageResponse(message: Message): MessageResponse {
  return {
    id: message.id,
    role: message.role,
    authorUserId: message.authorUserId,
    bodyText: message.bodyText,
    taskId: message.taskId,
    createdAt: message.createdAt.toISOString(),
  };
}

export function toThreadDetailResponse({ thread, messages }: ThreadWithMessages): ThreadDetailResponse {
  return { thread: toThreadResponse(thread), messages: messages.map(toMessageResponse) };
}

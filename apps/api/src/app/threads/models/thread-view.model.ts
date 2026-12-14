import type { Message } from './message.model.ts';
import type { Thread } from './thread.model.ts';

export interface ThreadWithMessages {
  thread: Thread;
  messages: Message[];
}

export interface NewThreadRequest {
  ownerUserId: string;
  spaceSlug: string;
  title: string;
  bodyText: string;
}

export interface ReplyRequest {
  threadId: string;
  authorUserId: string;
  bodyText: string;
}

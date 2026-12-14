import type { Channel } from '../constants/thread.constant.ts';
import type { Message } from './message.model.ts';
import type { Thread } from './thread.model.ts';

export interface ThreadWithMessages {
  thread: Thread;
  messages: Message[];
}

export interface NewThreadRequest {
  authorUserId: string;
  channel: Channel;
  spaceSlug: string;
  title: string;
  bodyText: string;
}

export interface ReplyRequest {
  threadId: string;
  authorUserId: string;
  channel: Channel;
  bodyText: string;
}

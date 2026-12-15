import type { Lesson } from '../../lessons/models/lesson.model.ts';
import type { Channel } from '../constants/thread.constant.ts';
import type { Message } from './message.model.ts';
import type { Thread } from './thread.model.ts';

export interface ThreadWithMessages {
  thread: Thread;
  messages: Message[];
  // True when older messages exist beyond the ones returned.
  truncated: boolean;
  proposals: Lesson[];
}

// What the agent plane needs from threads: reading one, the same way a household member does.
export interface ThreadReader {
  show(threadId: string): Promise<ThreadWithMessages>;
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
  // Lessons proposed on this thread that the reply settles; the reply text is the reason.
  approve: readonly string[];
  reject: readonly string[];
}

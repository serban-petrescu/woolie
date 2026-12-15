import type { SessionUrls } from '../../common/integrations/aws/session-store.service.ts';
import type { Lesson } from '../../lessons/models/lesson.model.ts';
import type { Task } from '../../tasks/models/task.model.ts';
import type { Message } from '../../threads/models/message.model.ts';
import type { Thread } from '../../threads/models/thread.model.ts';

export interface AgentTaskContext {
  task: Task;
  thread: Thread;
  batch: Message[];
  owesReply: boolean;
  session: SessionUrls;
  model: { provider: string; model: string; baseUrl: string; apiKey: string };
  skills: Lesson[];
  memories: Lesson[];
  github: { token: string; repository: string; commitName: string; commitEmail: string };
}

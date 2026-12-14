import type { Task } from '../../tasks/models/task.model.ts';
import type { Message } from './message.model.ts';

export type StepOutcome =
  | { kind: 'busy'; activeTaskId: string }
  | { kind: 'idle' }
  | { kind: 'not_found' }
  | { kind: 'started'; task: Task; batch: Message[] };

export interface TaskCompletion {
  taskId: string;
  status: 'succeeded' | 'failed';
  errorText?: string | undefined;
}

export type CompletionOutcome = { kind: 'completed'; threadId: string } | { kind: 'stale' } | { kind: 'not_found' };

import type { Task } from '../../tasks/models/task.model.ts';
import type { Message } from './message.model.ts';

// `recoveredTaskId` is the abandoned task this step marked failed to free the thread.
export type StepOutcome =
  | { kind: 'busy'; activeTaskId: string; recoveredTaskId?: undefined }
  | { kind: 'idle'; recoveredTaskId?: string | undefined }
  | { kind: 'not_found'; recoveredTaskId?: undefined }
  | { kind: 'started'; task: Task; batch: Message[]; recoveredTaskId?: string | undefined };

export interface TaskCompletion {
  taskId: string;
  status: 'succeeded' | 'failed';
  errorText?: string | undefined;
}

export type CompletionOutcome = { kind: 'completed'; threadId: string } | { kind: 'stale' } | { kind: 'not_found' };

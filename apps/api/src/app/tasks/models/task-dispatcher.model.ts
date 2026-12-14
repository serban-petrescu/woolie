import type { Task } from './task.model.ts';

export interface TaskDispatchResult {
  // The provider's identifier for the run it started, e.g. a GitHub Actions run id.
  providerRunRef: string;
}

// Starts the runtime that executes a task. Called only after the task row is committed.
export interface TaskDispatcher {
  dispatch(task: Task): Promise<TaskDispatchResult>;
}

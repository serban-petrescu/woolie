import type { Task } from './task.model.ts';

// Starts the runtime that executes a task. Called only after the task row is committed.
export interface TaskDispatcher {
  dispatch(task: Task): Promise<void>;
}

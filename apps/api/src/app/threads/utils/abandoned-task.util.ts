import type { Task } from '../../tasks/models/task.model.ts';
import { ABANDONED_TASK_AFTER_MS } from '../constants/mailbox.constant.ts';

// A task that started (or was dispatched, if it never started) longer ago than any worker can run
// will never report back, so the thread it holds may be released.
export function isTaskAbandoned(task: Pick<Task, 'createdAt' | 'startedAt'>, now: Date): boolean {
  const since = task.startedAt ?? task.createdAt;
  return now.getTime() - since.getTime() > ABANDONED_TASK_AFTER_MS;
}

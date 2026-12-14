import { getAppLogger } from '../../common/utils/logger.util.ts';
import type { TaskDispatchResult, TaskDispatcher } from '../models/task-dispatcher.model.ts';
import type { Task } from '../models/task.model.ts';

const logger = getAppLogger('noop-dispatcher');

// Placeholder until the GitHub Actions dispatcher lands: tasks are queued and recorded, nothing runs them.
export class NoopTaskDispatcherService implements TaskDispatcher {
  dispatch(task: Task): Promise<TaskDispatchResult> {
    logger.info('task queued without a runtime', { taskId: task.id, threadId: task.threadId });
    return Promise.resolve({ providerRunRef: 'unassigned' });
  }
}

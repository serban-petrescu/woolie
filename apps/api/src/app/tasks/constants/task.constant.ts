import { TASK_STATUSES } from '@woolie/shared/constants/task.constant';

export { TASK_STATUSES };
export type TaskStatus = (typeof TASK_STATUSES)[number];

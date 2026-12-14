export const TASK_STATUSES = ['queued', 'running', 'succeeded', 'failed'] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

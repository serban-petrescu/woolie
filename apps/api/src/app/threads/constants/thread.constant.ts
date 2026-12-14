export const MESSAGE_ROLES = ['user', 'assistant', 'system', 'event'] as const;

// Roles a human writes; a task whose batch contains one owes the thread a reply.
export const HUMAN_MESSAGE_ROLES: readonly (typeof MESSAGE_ROLES)[number][] = ['user'];

export const THREAD_LIST_LIMIT = 50;
export const THREAD_MESSAGES_LIMIT = 200;

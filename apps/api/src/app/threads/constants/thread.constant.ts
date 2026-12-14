// How a message or thread reached Woolie. Each new channel adds a value here and to the CHECK constraints.
export const CHANNELS = ['cli'] as const;

export const AUTHOR_KINDS = ['human', 'agent', 'system'] as const;

export type Channel = (typeof CHANNELS)[number];
export type AuthorKind = (typeof AUTHOR_KINDS)[number];

export const THREAD_LIST_LIMIT = 50;
export const THREAD_MESSAGES_LIMIT = 200;

// How a message or thread reached Woolie. Each new channel adds a value here and a migration widens the CHECK.
export const CHANNELS = ['cli'] as const;

export const AUTHOR_KINDS = ['human', 'agent', 'system'] as const;

import { AUTHOR_KINDS, CHANNELS } from '@woolie/shared/constants/thread.constant';

export { AUTHOR_KINDS, CHANNELS };

export type Channel = (typeof CHANNELS)[number];
export type AuthorKind = (typeof AUTHOR_KINDS)[number];

export const THREAD_LIST_LIMIT = 50;
export const THREAD_MESSAGES_LIMIT = 200;

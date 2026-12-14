import { SESSION_KEY_PREFIX } from '@woolie/shared/constants/session.constant';

// The only key a task may record as its session: the one it was issued an upload URL for.
export function sessionKeyFor(threadId: string, taskId: string): string {
  return `${SESSION_KEY_PREFIX}/${threadId}/${taskId}.jsonl`;
}

import { describe, expect, it } from 'vitest';

import { ABANDONED_TASK_AFTER_MS } from '../constants/mailbox.constant.ts';
import { isTaskAbandoned } from './abandoned-task.util.ts';

const NOW = new Date('2026-12-14T10:00:00Z');

function ago(ms: number): Date {
  return new Date(NOW.getTime() - ms);
}

describe('isTaskAbandoned', () => {
  it('keeps a running task that is within the worker timeout', () => {
    expect(isTaskAbandoned({ createdAt: ago(ABANDONED_TASK_AFTER_MS * 2), startedAt: ago(60_000) }, NOW)).toBe(false);
  });

  it('abandons a running task that started longer ago than a worker can run', () => {
    expect(
      isTaskAbandoned(
        { createdAt: ago(ABANDONED_TASK_AFTER_MS + 2), startedAt: ago(ABANDONED_TASK_AFTER_MS + 1) },
        NOW,
      ),
    ).toBe(true);
  });

  it('measures a task that never started from its dispatch', () => {
    expect(isTaskAbandoned({ createdAt: ago(60_000), startedAt: null }, NOW)).toBe(false);
    expect(isTaskAbandoned({ createdAt: ago(ABANDONED_TASK_AFTER_MS + 1), startedAt: null }, NOW)).toBe(true);
  });

  it('keeps a task exactly at the limit', () => {
    expect(isTaskAbandoned({ createdAt: ago(ABANDONED_TASK_AFTER_MS), startedAt: null }, NOW)).toBe(false);
  });
});

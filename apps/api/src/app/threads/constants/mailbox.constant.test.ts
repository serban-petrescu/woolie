import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { ABANDONED_TASK_AFTER_MS } from './mailbox.constant.ts';

const WORKER_WORKFLOW = new URL('../../../../../../.github/workflows/woolie-worker.yml', import.meta.url);

// The workflow has one job; a second timeout would make "the worker's timeout" ambiguous, so fail loudly.
function workerTimeoutMinutes(): number {
  const matches = [...readFileSync(WORKER_WORKFLOW, 'utf8').matchAll(/^\s*timeout-minutes:\s*(\d+)\s*$/gm)];
  expect(matches).toHaveLength(1);
  return Number(matches[0]?.[1]);
}

describe('ABANDONED_TASK_AFTER_MS', () => {
  it('exceeds the worker job timeout, so a task is never abandoned while its worker may still run', () => {
    expect(ABANDONED_TASK_AFTER_MS).toBeGreaterThan(workerTimeoutMinutes() * 60 * 1000);
  });
});

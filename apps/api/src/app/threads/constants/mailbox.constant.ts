export const FAILED_TURN_NOTICE = 'Woolie could not finish this turn. Reply to try again.';
export const DISPATCH_FAILED_ERROR = 'the runtime could not be started';
export const ABANDONED_TASK_ERROR = 'the worker never reported back';

// Must exceed the worker job timeout in .github/workflows/woolie-worker.yml (enforced by a test); the margin covers
// clock skew and the time between the timeout and the runner tearing down.
export const ABANDONED_TASK_AFTER_MS = 70 * 60 * 1000;

import { SCRUBBED_ENV_NAMES, SCRUBBED_ENV_PREFIXES } from '../constants/worker.constant.ts';

// Pi's bash tool inherits process.env, so every runner credential is removed before Pi starts.
export function scrubEnvironment(env: NodeJS.ProcessEnv): string[] {
  const removed: string[] = [];
  for (const name of Object.keys(env)) {
    const sensitive =
      (SCRUBBED_ENV_NAMES as readonly string[]).includes(name) ||
      SCRUBBED_ENV_PREFIXES.some((prefix) => name.startsWith(prefix));
    if (sensitive) {
      // Deleting from process.env is the only way to keep a variable out of child processes.
      Reflect.deleteProperty(env, name);
      removed.push(name);
    }
  }
  return removed;
}

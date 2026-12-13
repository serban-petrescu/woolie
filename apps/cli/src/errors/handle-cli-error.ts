import { ORPCError } from '@orpc/client';

import { CliError } from './cli-error.ts';

export function handleCliError(error: unknown): void {
  console.error(describeError(error));
  process.exitCode = 1;
}

function describeError(error: unknown): string {
  if (error instanceof CliError) {
    return error.message;
  }
  if (error instanceof ORPCError) {
    return error.status === 401
      ? 'Your session is no longer valid. Run `woolie login` again.'
      : `Woolie API error ${String(error.status)}: ${error.message}`;
  }
  if (error instanceof TypeError && error.message === 'fetch failed') {
    return 'Cannot reach the Woolie API. Check your connection and the API URL.';
  }
  return `Unexpected error: ${error instanceof Error ? error.message : String(error)}`;
}

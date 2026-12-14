import { text } from 'node:stream/consumers';

import { CliError } from '../errors/cli-error.ts';

// Long messages come through stdin so they never need shell quoting.
export async function readMessageBody(
  inline: string | undefined,
  stdin: NodeJS.ReadableStream = process.stdin,
): Promise<string> {
  const body = inline ?? (process.stdin.isTTY ? '' : await text(stdin));
  const trimmed = body.trim();
  if (trimmed.length === 0) {
    throw new CliError('Pass the message with -m or pipe it through stdin.');
  }
  return trimmed;
}

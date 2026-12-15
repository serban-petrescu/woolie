import { Command } from 'commander';

import { withErrorHandling } from '../errors/with-error-handling.ts';
import { readMessageBody } from '../input/message-body.util.ts';
import type { WoolieContext } from '../woolie-context.ts';

interface ReplyOptions {
  message?: string;
  approve: string[];
  reject: string[];
}

function collect(value: string, previous: string[]): string[] {
  return [...previous, value];
}

export function replyCommand(context: WoolieContext): Command {
  return new Command('reply')
    .description('Reply to a thread; Woolie picks it up as soon as it is free')
    .argument('<threadId>')
    .option('-m, --message <text>', 'message (reads stdin when omitted); it is the reason for any decision')
    .option('--approve <lessonId>', 'approve a lesson proposed on this thread (repeatable)', collect, [])
    .option('--reject <lessonId>', 'reject a lesson proposed on this thread (repeatable)', collect, [])
    .action(
      withErrorHandling(async (threadId: string, options: ReplyOptions) => {
        const { message } = await context.authenticatedClient().threads.reply({
          threadId,
          message: await readMessageBody(options.message),
          approve: options.approve,
          reject: options.reject,
        });
        console.log(message.id);
      }),
    );
}

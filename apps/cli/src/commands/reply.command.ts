import { Command } from 'commander';

import { withErrorHandling } from '../errors/with-error-handling.ts';
import { readMessageBody } from '../input/message-body.util.ts';
import type { WoolieContext } from '../woolie-context.ts';

export function replyCommand(context: WoolieContext): Command {
  return new Command('reply')
    .description('Reply to a thread; Woolie picks it up as soon as it is free')
    .argument('<threadId>')
    .option('-m, --message <text>', 'message (reads stdin when omitted)')
    .action(
      withErrorHandling(async (threadId: string, options: { message?: string }) => {
        const { message } = await context
          .authenticatedClient()
          .threads.reply({ threadId, message: await readMessageBody(options.message) });
        console.log(message.id);
      }),
    );
}

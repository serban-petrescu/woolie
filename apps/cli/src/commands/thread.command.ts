import { Command } from 'commander';

import { withErrorHandling } from '../errors/with-error-handling.ts';
import { readMessageBody } from '../input/message-body.util.ts';
import { formatTable } from '../output/format-table.ts';
import { formatThreadDetail } from '../output/format-thread.ts';
import type { WoolieContext } from '../woolie-context.ts';

interface NewThreadOptions {
  space: string;
  title: string;
  message?: string;
}

export function threadCommand(context: WoolieContext): Command {
  const thread = new Command('thread').description('Start, list, and read threads');

  thread
    .command('new')
    .description('Start a thread; Woolie picks it up immediately')
    .option('-s, --space <slug>', 'space to start the thread in', 'home')
    .option('-t, --title <title>', 'short title', '')
    .option('-m, --message <text>', 'first message (reads stdin when omitted)')
    .action(
      withErrorHandling(async (options: NewThreadOptions) => {
        const detail = await context.authenticatedClient().threads.create({
          space: options.space,
          title: options.title,
          message: await readMessageBody(options.message),
        });
        console.log(detail.thread.id);
      }),
    );

  thread
    .command('ls')
    .description('List your threads, most recent first')
    .action(
      withErrorHandling(async () => {
        const { threads } = await context.authenticatedClient().threads.list();
        console.log(
          formatTable(
            ['ID', 'ACTIVITY', 'STATUS', 'TITLE'],
            threads.map((item) => [
              item.id,
              item.lastActivityAt.slice(0, 16).replace('T', ' '),
              item.busy ? 'working' : 'idle',
              item.title,
            ]),
          ),
        );
      }),
    );

  thread
    .command('show')
    .description('Print a thread and its messages')
    .argument('<threadId>')
    .action(
      withErrorHandling(async (threadId: string) => {
        const client = context.authenticatedClient();
        const [detail, { user }] = await Promise.all([client.threads.get({ threadId }), client.users.me()]);
        console.log(formatThreadDetail(detail, user.id));
      }),
    );

  return thread;
}

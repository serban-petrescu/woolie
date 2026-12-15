import { isThreadId } from '@woolie/shared/utils/id.util';
import { Command } from 'commander';

import { REFLECTION_SPACE, reflectionRequest } from '../constants/reflection.constant.ts';
import { CliError } from '../errors/cli-error.ts';
import { withErrorHandling } from '../errors/with-error-handling.ts';
import type { WoolieContext } from '../woolie-context.ts';

export function reflectCommand(context: WoolieContext): Command {
  return new Command('reflect')
    .description('Start a thread where Woolie reflects on finished work and proposes lessons for you to settle')
    .argument('<threadId>', 'the thread whose work to learn from')
    .action(
      withErrorHandling(async (threadId: string) => {
        if (!isThreadId(threadId)) {
          throw new CliError(`${threadId} is not a thread id.`);
        }
        const client = context.authenticatedClient();
        await client.threads.get({ threadId });
        const detail = await client.threads.create({
          space: REFLECTION_SPACE,
          title: `Reflection on ${threadId}`,
          message: reflectionRequest([threadId]),
        });
        console.log(detail.thread.id);
      }),
    );
}

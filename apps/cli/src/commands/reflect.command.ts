import { isThreadId } from '@woolie/shared/utils/id.util';
import { Command } from 'commander';

import { REFLECTION_SPACE, reflectionRequest, reflectionTitle } from '../constants/reflection.constant.ts';
import { CliError } from '../errors/cli-error.ts';
import { withErrorHandling } from '../errors/with-error-handling.ts';
import type { WoolieContext } from '../woolie-context.ts';

export function reflectCommand(context: Pick<WoolieContext, 'authenticatedClient'>): Command {
  return new Command('reflect')
    .description('Start one thread where Woolie reflects on finished work and proposes lessons for you to settle')
    .argument('<threadId...>', 'the threads whose work to learn from, together')
    .action(
      withErrorHandling(async (givenIds: string[]) => {
        const threadIds = [...new Set(givenIds)];
        const malformed = threadIds.filter((threadId) => !isThreadId(threadId));
        if (malformed.length > 0) {
          throw new CliError(`Not thread ids: ${malformed.join(', ')}.`);
        }
        const client = context.authenticatedClient();
        // Every thread must exist before the reflection thread is created, so a typo never leaves a half-made reflection.
        await Promise.all(threadIds.map((threadId) => client.threads.get({ threadId })));
        const detail = await client.threads.create({
          space: REFLECTION_SPACE,
          title: reflectionTitle(threadIds),
          message: reflectionRequest(threadIds),
        });
        console.log(detail.thread.id);
      }),
    );
}

import { Command } from 'commander';

import { withErrorHandling } from '../errors/with-error-handling.ts';
import type { WoolieContext } from '../woolie-context.ts';

export function logoutCommand(context: WoolieContext): Command {
  return new Command('logout').description('Forget the stored session').action(
    withErrorHandling(async () => {
      context.credentialsStore.clear();
      console.log('Signed out.');
      return Promise.resolve();
    }),
  );
}

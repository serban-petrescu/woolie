import { Command } from 'commander';

import { withErrorHandling } from '../errors/with-error-handling.ts';
import type { WoolieContext } from '../woolie-context.ts';

export function whoamiCommand(context: WoolieContext): Command {
  return new Command('whoami').description('Show the signed-in user').action(
    withErrorHandling(async () => {
      const { user } = await context.authenticatedClient().users.me();
      console.log(`${user.email} (${user.id})`);
    }),
  );
}

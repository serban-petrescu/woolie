import { Command } from 'commander';

import { CliError } from '../errors/cli-error.ts';
import { withErrorHandling } from '../errors/with-error-handling.ts';
import type { WoolieContext } from '../woolie-context.ts';

export function loginCommand(context: WoolieContext): Command {
  return new Command('login')
    .description('Sign in through the browser')
    .option('--api <url>', 'Woolie API URL (remembered after the first login)')
    .action(
      withErrorHandling(async (options: { api?: string }) => {
        const apiUrl = (options.api ?? context.credentialsStore.read()?.apiUrl)?.replace(/\/+$/, '');
        if (!apiUrl) {
          throw new CliError('Pass --api <url> on the first login.');
        }
        const authConfig = await context.publicClient(apiUrl).authConfig.get();
        const tokens = await context.oauth(authConfig).loginWithBrowser();
        context.credentialsStore.write({
          apiUrl,
          cognitoDomain: authConfig.cognitoDomain,
          clientId: authConfig.clientId,
          ...tokens,
        });
        const { user } = await context.authenticatedClient().users.me();
        console.log(`Signed in as ${user.email}`);
      }),
    );
}

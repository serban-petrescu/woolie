import { Command } from 'commander';

import { withErrorHandling } from '../errors/with-error-handling.ts';
import { formatTable } from '../output/format-table.ts';
import type { WoolieContext } from '../woolie-context.ts';

export function spaceCommand(context: WoolieContext): Command {
  const space = new Command('space').description('Work with spaces');

  space
    .command('ls')
    .description('List spaces')
    .action(
      withErrorHandling(async () => {
        const { spaces } = await context.authenticatedClient().spaces.list();
        console.log(
          formatTable(
            ['SLUG', 'NAME', 'DESCRIPTION'],
            spaces.map((item) => [item.slug, item.name, item.description]),
          ),
        );
      }),
    );

  return space;
}

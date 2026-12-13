import { Command } from 'commander';

import { loginCommand } from './commands/login.command.ts';
import { logoutCommand } from './commands/logout.command.ts';
import { spaceCommand } from './commands/space.command.ts';
import { whoamiCommand } from './commands/whoami.command.ts';
import { WoolieContext } from './woolie-context.ts';

export function createWoolieProgram(context = new WoolieContext()): Command {
  return new Command()
    .name('woolie')
    .description('Talk to Woolie from the terminal.')
    .addCommand(loginCommand(context))
    .addCommand(logoutCommand(context))
    .addCommand(whoamiCommand(context))
    .addCommand(spaceCommand(context));
}

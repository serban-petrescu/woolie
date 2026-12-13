import { parseArgs } from 'node:util';

import { authenticatedClient, createClient } from './client.ts';
import { clearCredentials, loadCredentials, saveCredentials } from './credentials.ts';
import { loginWithBrowser } from './oauth.ts';

const USAGE = `Usage: woolie <command>

Commands:
  login [--api <url>]   Sign in through the browser
  logout                Forget stored credentials
  whoami                Show the signed-in user
  space ls              List spaces`;

async function login(args: string[]): Promise<void> {
  const { values } = parseArgs({ args, options: { api: { type: 'string' } } });
  const apiUrl = (values.api ?? (await loadCredentials())?.apiUrl)?.replace(/\/+$/, '');
  if (!apiUrl) {
    throw new Error('Pass --api <url> on the first login.');
  }
  const auth = await createClient(apiUrl).authConfig();
  const tokens = await loginWithBrowser(auth);
  await saveCredentials({ apiUrl, cognitoDomain: auth.cognitoDomain, clientId: auth.clientId, ...tokens });
  const { user } = await (await authenticatedClient()).me();
  console.log(`Signed in as ${user.email}`);
}

async function whoami(): Promise<void> {
  const { user } = await (await authenticatedClient()).me();
  console.log(`${user.email} (${user.id})`);
}

async function listSpaces(): Promise<void> {
  const { spaces } = await (await authenticatedClient()).spaces.list();
  for (const space of spaces) {
    console.log(`${space.slug.padEnd(16)} ${space.name}`);
  }
}

async function main(argv: string[]): Promise<void> {
  const [command, ...rest] = argv;
  switch (command) {
    case 'login':
      return login(rest);
    case 'logout':
      return clearCredentials();
    case 'whoami':
      return whoami();
    case 'space':
      if (rest[0] === 'ls') {
        return listSpaces();
      }
      break;
  }
  console.log(USAGE);
  process.exitCode = command ? 1 : 0;
}

main(process.argv.slice(2)).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});

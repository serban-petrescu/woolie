import { CLI_CALLBACK_PATH, CLI_CALLBACK_PORT, CLI_CALLBACK_URL } from '@woolie/shared/constants/auth.constant';
import { type IncomingMessage, type ServerResponse, createServer } from 'node:http';

import { CliError } from '../../errors/cli-error.ts';
import { CALLBACK_TIMEOUT_MS } from '../constants/oauth.constant.ts';

export class CallbackServerService {
  waitForCode(expectedState: string): Promise<string> {
    const { promise, resolve, reject } = Promise.withResolvers<string>();

    const server = createServer((req, res) => {
      const code = readAuthorizationCode(req, res, expectedState);
      if (code === undefined) {
        return;
      }
      settle();
      if (code) {
        resolve(code);
      } else {
        reject(new CliError('Sign-in was rejected or tampered with.'));
      }
    });
    const timeout = setTimeout(() => {
      settle();
      reject(new CliError('Timed out waiting for the browser sign-in.'));
    }, CALLBACK_TIMEOUT_MS);
    const settle = () => {
      clearTimeout(timeout);
      server.close();
    };

    server.once('error', (error) => {
      settle();
      reject(new CliError(`Cannot listen on port ${String(CLI_CALLBACK_PORT)}.`, { cause: error }));
    });
    // Binds the IPv4 loopback literally: 'localhost' can resolve to ::1 and hide port conflicts.
    server.listen(CLI_CALLBACK_PORT, '127.0.0.1');
    return promise;
  }
}

// undefined: not the callback request; null: callback with a missing code or forged state.
function readAuthorizationCode(
  req: IncomingMessage,
  res: ServerResponse,
  expectedState: string,
): string | null | undefined {
  const url = new URL(req.url ?? '/', CLI_CALLBACK_URL);
  if (url.pathname !== CLI_CALLBACK_PATH) {
    res.writeHead(404).end();
    return undefined;
  }
  const code = url.searchParams.get('code');
  const accepted = code !== null && url.searchParams.get('state') === expectedState;
  res
    .writeHead(accepted ? 200 : 400, { 'content-type': 'text/plain' })
    .end(accepted ? 'Signed in to Woolie. You can close this tab.' : 'Woolie sign-in failed.');
  return accepted ? code : null;
}

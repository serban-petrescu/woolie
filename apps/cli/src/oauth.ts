import type { AuthConfig } from '@woolie/shared/contract';
import { spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';

// Must match the callback URL registered on the Cognito app client.
export const CALLBACK_PORT = 53682;
const REDIRECT_URI = `http://localhost:${String(CALLBACK_PORT)}/callback`;
const SCOPES = 'openid email profile';

export interface TokenSet {
  idToken: string;
  refreshToken: string;
  expiresAt: number;
}

interface TokenResponse {
  id_token: string;
  refresh_token?: string;
  expires_in: number;
}

function base64Url(buffer: Buffer): string {
  return buffer.toString('base64url');
}

function openBrowser(url: string): void {
  const [command, args] =
    process.platform === 'win32'
      ? ['rundll32', ['url.dll,FileProtocolHandler', url]]
      : process.platform === 'darwin'
        ? ['open', [url]]
        : ['xdg-open', [url]];
  spawn(command, args, { stdio: 'ignore', detached: true }).unref();
}

function waitForCode(expectedState: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const server = createServer((req, res) => {
      const url = new URL(req.url ?? '/', REDIRECT_URI);
      if (url.pathname !== '/callback') {
        res.writeHead(404).end();
        return;
      }
      const code = url.searchParams.get('code');
      const state = url.searchParams.get('state');
      const ok = code !== null && state === expectedState;
      res
        .writeHead(ok ? 200 : 400, { 'content-type': 'text/plain' })
        .end(ok ? 'Woolie login complete. You can close this tab.' : 'Woolie login failed.');
      server.close();
      if (ok) {
        resolve(code);
      } else {
        reject(new Error(url.searchParams.get('error_description') ?? 'login was rejected'));
      }
    });
    server.on('error', reject);
    server.listen(CALLBACK_PORT, '127.0.0.1');
  });
}

async function requestTokens(auth: AuthConfig, body: Record<string, string>): Promise<TokenResponse> {
  const response = await fetch(`${auth.cognitoDomain}/oauth2/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: auth.clientId, ...body }),
  });
  if (!response.ok) {
    throw new Error(`token endpoint returned ${String(response.status)}`);
  }
  return (await response.json()) as TokenResponse;
}

export async function loginWithBrowser(auth: AuthConfig): Promise<TokenSet> {
  const verifier = base64Url(randomBytes(32));
  const challenge = base64Url(createHash('sha256').update(verifier).digest());
  const state = base64Url(randomBytes(16));
  const authorizeUrl = new URL(`${auth.cognitoDomain}/oauth2/authorize`);
  authorizeUrl.search = new URLSearchParams({
    response_type: 'code',
    client_id: auth.clientId,
    redirect_uri: REDIRECT_URI,
    scope: SCOPES,
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  }).toString();

  const codePromise = waitForCode(state);
  console.log(`Opening the browser to sign in. If it does not open, visit:\n${authorizeUrl.toString()}`);
  openBrowser(authorizeUrl.toString());
  const code = await codePromise;

  const tokens = await requestTokens(auth, {
    grant_type: 'authorization_code',
    code,
    redirect_uri: REDIRECT_URI,
    code_verifier: verifier,
  });
  if (!tokens.refresh_token) {
    throw new Error('token endpoint returned no refresh token');
  }
  return { idToken: tokens.id_token, refreshToken: tokens.refresh_token, expiresAt: expiry(tokens.expires_in) };
}

export async function refreshTokens(auth: AuthConfig, refreshToken: string): Promise<TokenSet> {
  const tokens = await requestTokens(auth, { grant_type: 'refresh_token', refresh_token: refreshToken });
  return { idToken: tokens.id_token, refreshToken, expiresAt: expiry(tokens.expires_in) };
}

function expiry(expiresInSeconds: number): number {
  // Refresh a minute early so a token never expires mid-request.
  return Date.now() + (expiresInSeconds - 60) * 1000;
}

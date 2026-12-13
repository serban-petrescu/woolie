import { CLI_CALLBACK_URL } from '@woolie/shared/constants/auth.constant';
import { z } from 'zod';

import { CliError } from '../../errors/cli-error.ts';
import { OAUTH_SCOPES } from '../constants/oauth.constant.ts';
import type { OAuthClientConfig, TokenRefresher, TokenSet } from '../models/credentials.model.ts';
import { createPkce, createState } from '../utils/pkce.util.ts';
import { expiresAtFrom } from '../utils/token-expiry.util.ts';
import type { CallbackServerService } from './callback-server.service.ts';

const tokenResponseSchema = z.object({
  id_token: z.string(),
  refresh_token: z.string().optional(),
  expires_in: z.number(),
});

export class CognitoOAuthService implements TokenRefresher {
  private readonly config: OAuthClientConfig;
  private readonly callbackServer: CallbackServerService;
  private readonly openUrl: (url: string) => void;

  constructor(config: OAuthClientConfig, callbackServer: CallbackServerService, openUrl: (url: string) => void) {
    this.config = config;
    this.callbackServer = callbackServer;
    this.openUrl = openUrl;
  }

  async loginWithBrowser(): Promise<TokenSet> {
    const pkce = createPkce();
    const state = createState();
    const authorizeUrl = new URL(`${this.config.cognitoDomain}/oauth2/authorize`);
    authorizeUrl.search = new URLSearchParams({
      response_type: 'code',
      client_id: this.config.clientId,
      redirect_uri: CLI_CALLBACK_URL,
      scope: OAUTH_SCOPES,
      state,
      code_challenge: pkce.challenge,
      code_challenge_method: 'S256',
    }).toString();

    const code = this.callbackServer.waitForCode(state);
    console.log(`Opening the browser to sign in. If it does not open, visit:\n${authorizeUrl.toString()}`);
    this.openUrl(authorizeUrl.toString());

    const tokens = await this.requestTokens({
      grant_type: 'authorization_code',
      code: await code,
      redirect_uri: CLI_CALLBACK_URL,
      code_verifier: pkce.verifier,
    });
    if (!tokens.refresh_token) {
      throw new CliError('Cognito returned no refresh token.');
    }
    return {
      idToken: tokens.id_token,
      refreshToken: tokens.refresh_token,
      expiresAt: expiresAtFrom(tokens.expires_in),
    };
  }

  async refresh(refreshToken: string): Promise<TokenSet> {
    const tokens = await this.requestTokens({ grant_type: 'refresh_token', refresh_token: refreshToken });
    return { idToken: tokens.id_token, refreshToken, expiresAt: expiresAtFrom(tokens.expires_in) };
  }

  private async requestTokens(body: Record<string, string>): Promise<z.infer<typeof tokenResponseSchema>> {
    const response = await fetch(`${this.config.cognitoDomain}/oauth2/token`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: this.config.clientId, ...body }),
    });
    if (!response.ok) {
      throw new CliError(`Sign-in failed: Cognito token endpoint returned ${String(response.status)}.`);
    }
    return tokenResponseSchema.parse(await response.json());
  }
}

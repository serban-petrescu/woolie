import type { OAuthClientConfig, StoredCredentials } from './auth/models/credentials.model.ts';
import { CallbackServerService } from './auth/services/callback-server.service.ts';
import { CognitoOAuthService } from './auth/services/cognito-oauth.service.ts';
import { CredentialsStoreService } from './auth/services/credentials-store.service.ts';
import { SessionService } from './auth/services/session.service.ts';
import { openBrowser } from './auth/utils/open-browser.util.ts';
import { type WoolieApiClient, createWoolieApiClient } from './client/woolie-api-client.ts';

// Composition root for commands: every collaborator is built here, never inside a command.
export class WoolieContext {
  readonly credentialsStore = new CredentialsStoreService();
  readonly session = new SessionService(this.credentialsStore, (credentials) => this.oauth(credentials));

  oauth(config: OAuthClientConfig): CognitoOAuthService {
    return new CognitoOAuthService(config, new CallbackServerService(), openBrowser);
  }

  publicClient(apiUrl: string): WoolieApiClient {
    return createWoolieApiClient(apiUrl);
  }

  authenticatedClient(): WoolieApiClient {
    const credentials: StoredCredentials = this.session.requireCredentials();
    return createWoolieApiClient(credentials.apiUrl, () => this.session.idToken());
  }
}

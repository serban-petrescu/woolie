import { CliError } from '../../errors/cli-error.ts';
import type { CredentialsStore, StoredCredentials, TokenRefresher } from '../models/credentials.model.ts';
import { isExpired } from '../utils/token-expiry.util.ts';

export class SessionService {
  private readonly store: CredentialsStore;
  private readonly oauthFor: (credentials: StoredCredentials) => TokenRefresher;

  constructor(store: CredentialsStore, oauthFor: (credentials: StoredCredentials) => TokenRefresher) {
    this.store = store;
    this.oauthFor = oauthFor;
  }

  requireCredentials(): StoredCredentials {
    const credentials = this.store.read();
    if (!credentials) {
      throw new CliError('Not signed in. Run `woolie login --api <url>` first.');
    }
    return credentials;
  }

  async idToken(): Promise<string> {
    const credentials = this.requireCredentials();
    if (!isExpired(credentials.expiresAt)) {
      return credentials.idToken;
    }
    const tokens = await this.oauthFor(credentials).refresh(credentials.refreshToken);
    this.store.write({ ...credentials, ...tokens });
    return tokens.idToken;
  }
}

import { describe, expect, it, vi } from 'vitest';

import type { CredentialsStore, StoredCredentials, TokenRefresher } from '../models/credentials.model.ts';
import { SessionService } from './session.service.ts';

const credentials: StoredCredentials = {
  apiUrl: 'https://api.example.test',
  cognitoDomain: 'https://auth.example.test',
  clientId: 'client',
  idToken: 'old-token',
  refreshToken: 'refresh',
  expiresAt: Date.now() + 60_000,
};

function createStoreFake(stored: StoredCredentials | undefined) {
  return {
    read: vi.fn<CredentialsStore['read']>().mockReturnValue(stored),
    write: vi.fn<CredentialsStore['write']>(),
    clear: vi.fn<CredentialsStore['clear']>(),
  } satisfies CredentialsStore;
}

function createRefresherFake() {
  return { refresh: vi.fn<TokenRefresher['refresh']>() } satisfies TokenRefresher;
}

describe('SessionService', () => {
  it('returns the stored token while it is valid', async () => {
    const refresher = createRefresherFake();
    const session = new SessionService(createStoreFake(credentials), () => refresher);
    await expect(session.idToken()).resolves.toBe('old-token');
    expect(refresher.refresh).not.toHaveBeenCalled();
  });

  it('refreshes and persists an expired token', async () => {
    const store = createStoreFake({ ...credentials, expiresAt: Date.now() - 1 });
    const refresher = createRefresherFake();
    refresher.refresh.mockResolvedValue({ idToken: 'new-token', refreshToken: 'refresh', expiresAt: Date.now() + 1 });
    const session = new SessionService(store, () => refresher);
    await expect(session.idToken()).resolves.toBe('new-token');
    expect(store.write).toHaveBeenCalledWith(expect.objectContaining({ idToken: 'new-token' }));
  });

  it('fails clearly when nobody is signed in', async () => {
    const session = new SessionService(createStoreFake(undefined), createRefresherFake);
    await expect(session.idToken()).rejects.toThrow('Not signed in');
  });
});

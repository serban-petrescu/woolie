import { describe, expect, it, vi } from 'vitest';

import type { UserRepositoryPort } from '../models/user-repository.model.ts';
import type { User } from '../models/user.model.ts';
import { UserService } from './user.service.ts';

const identity = { sub: 'sub-1', email: 'serban@example.test' };
const user: User = {
  id: 'usr_000000000001',
  cognitoSub: 'sub-1',
  email: 'serban@example.test',
  displayName: '',
  createdAt: new Date(0),
  updatedAt: new Date(0),
};

function createRepositoryFake() {
  return {
    findByCognitoSub: vi.fn<UserRepositoryPort['findByCognitoSub']>().mockResolvedValue(undefined),
    insertIfAbsent: vi.fn<UserRepositoryPort['insertIfAbsent']>().mockResolvedValue(undefined),
  } satisfies UserRepositoryPort;
}

describe('UserService.resolveFromIdentity', () => {
  it('returns the existing user without inserting', async () => {
    const repository = createRepositoryFake();
    repository.findByCognitoSub.mockResolvedValue(user);
    await expect(new UserService(repository).resolveFromIdentity(identity)).resolves.toBe(user);
    expect(repository.insertIfAbsent).not.toHaveBeenCalled();
  });

  it('creates the user on first sign-in', async () => {
    const repository = createRepositoryFake();
    repository.insertIfAbsent.mockResolvedValue(user);
    await expect(new UserService(repository).resolveFromIdentity(identity)).resolves.toBe(user);
    expect(repository.insertIfAbsent).toHaveBeenCalledWith(
      expect.objectContaining({ cognitoSub: 'sub-1', email: 'serban@example.test' }),
    );
  });

  it('returns the row a concurrent sign-in created', async () => {
    const repository = createRepositoryFake();
    repository.findByCognitoSub.mockResolvedValueOnce(undefined).mockResolvedValueOnce(user);
    await expect(new UserService(repository).resolveFromIdentity(identity)).resolves.toBe(user);
  });
});

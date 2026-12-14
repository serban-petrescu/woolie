import { describe, expect, it, vi } from 'vitest';

import type { UserOnboardingHook } from '../models/user-onboarding.model.ts';
import type { UserRepositoryPort } from '../models/user-repository.model.ts';
import type { User } from '../models/user.model.ts';
import { UserService } from './user.service.ts';

const identity = { sub: 'sub-1', email: 'serban@example.test' };
const user: User = { id: 'usr_000000000001', cognitoSub: 'sub-1', createdAt: new Date(0) };

function createFakes() {
  const repository = {
    findByCognitoSub: vi.fn<UserRepositoryPort['findByCognitoSub']>().mockResolvedValue(undefined),
    insertIfAbsent: vi.fn<UserRepositoryPort['insertIfAbsent']>().mockResolvedValue(undefined),
    findPii: vi.fn<UserRepositoryPort['findPii']>(),
  } satisfies UserRepositoryPort;
  const onboarding = {
    onUserCreated: vi.fn<UserOnboardingHook['onUserCreated']>().mockResolvedValue(),
  } satisfies UserOnboardingHook;
  return { repository, onboarding, service: new UserService(repository, onboarding) };
}

describe('UserService.resolveFromIdentity', () => {
  it('returns the existing user without inserting or onboarding', async () => {
    const { repository, onboarding, service } = createFakes();
    repository.findByCognitoSub.mockResolvedValue(user);
    await expect(service.resolveFromIdentity(identity)).resolves.toBe(user);
    expect(repository.insertIfAbsent).not.toHaveBeenCalled();
    expect(onboarding.onUserCreated).not.toHaveBeenCalled();
  });

  it('creates the user with its personal data kept apart, then onboards them', async () => {
    const { repository, onboarding, service } = createFakes();
    repository.insertIfAbsent.mockResolvedValue(user);
    await expect(service.resolveFromIdentity(identity)).resolves.toBe(user);
    const [newUser, newPii] = repository.insertIfAbsent.mock.calls[0] ?? [];
    expect(newUser).toEqual({ id: expect.any(String) as string, cognitoSub: 'sub-1' });
    expect(newPii).toEqual({ userId: newUser?.id, email: 'serban@example.test' });
    expect(onboarding.onUserCreated).toHaveBeenCalledWith(user);
  });

  it('returns the row a concurrent sign-in created, without onboarding twice', async () => {
    const { repository, onboarding, service } = createFakes();
    repository.findByCognitoSub.mockResolvedValueOnce(undefined).mockResolvedValueOnce(user);
    await expect(service.resolveFromIdentity(identity)).resolves.toBe(user);
    expect(onboarding.onUserCreated).not.toHaveBeenCalled();
  });
});

import { newId } from '@woolie/shared/utils/id.util';
import { describe, expect, it } from 'vitest';

import { useTestDatabase } from '../../common/test/test-database.fixture.ts';
import { UserRepository } from './user.repository.ts';

const db = useTestDatabase();
const repository = new UserRepository(db);

function uniqueIdentity() {
  const id = newId('user');
  return { user: { id, cognitoSub: `sub-${id}` }, pii: { userId: id, email: `${id}@example.test` } };
}

describe('UserRepository', () => {
  it('stores the user and its personal data separately, then finds both', async () => {
    const { user, pii } = uniqueIdentity();
    await expect(repository.insertIfAbsent(user, pii)).resolves.toMatchObject(user);
    await expect(repository.findByCognitoSub(user.cognitoSub)).resolves.toMatchObject(user);
    await expect(repository.findPii(user.id)).resolves.toEqual({ ...pii, displayName: '' });
  });

  it('returns undefined instead of failing when the identity already exists', async () => {
    const { user, pii } = uniqueIdentity();
    await repository.insertIfAbsent(user, pii);
    const id = newId('user');
    await expect(repository.insertIfAbsent({ ...user, id }, { ...pii, userId: id })).resolves.toBeUndefined();
  });

  it('returns undefined for an unknown subject', async () => {
    await expect(repository.findByCognitoSub('missing')).resolves.toBeUndefined();
  });
});

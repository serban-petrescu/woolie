import { newId } from '@woolie/shared/utils/id.util';
import { describe, expect, it } from 'vitest';

import { useTestDatabase } from '../../common/test/test-database.fixture.ts';
import { UserRepository } from './user.repository.ts';

const db = useTestDatabase();
const repository = new UserRepository(db);

function uniqueIdentity() {
  const suffix = newId('user');
  return { id: suffix, cognitoSub: `sub-${suffix}`, email: `${suffix}@example.test` };
}

describe('UserRepository', () => {
  it('inserts a user and finds it by Cognito subject', async () => {
    const user = uniqueIdentity();
    const inserted = await repository.insertIfAbsent(user);
    expect(inserted).toMatchObject({ ...user, displayName: '' });
    await expect(repository.findByCognitoSub(user.cognitoSub)).resolves.toMatchObject(user);
  });

  it('returns undefined instead of failing when the identity already exists', async () => {
    const user = uniqueIdentity();
    await repository.insertIfAbsent(user);
    await expect(repository.insertIfAbsent({ ...user, id: newId('user') })).resolves.toBeUndefined();
  });

  it('returns undefined for an unknown subject', async () => {
    await expect(repository.findByCognitoSub('missing')).resolves.toBeUndefined();
  });
});

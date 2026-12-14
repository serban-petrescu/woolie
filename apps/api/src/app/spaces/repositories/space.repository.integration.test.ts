import { newId } from '@woolie/shared/utils/id.util';
import { describe, expect, it } from 'vitest';

import { seedUser } from '../../common/test/seed.fixture.ts';
import { useTestDatabase } from '../../common/test/test-database.fixture.ts';
import { SpaceRepository } from './space.repository.ts';

const db = useTestDatabase();
const repository = new SpaceRepository(db);
const ownerUserId = await seedUser(db);

function uniqueSpace() {
  const id = newId('space');
  return { id, ownerUserId, slug: `slug-${id}`, name: `Space ${id}` };
}

describe('SpaceRepository', () => {
  it('inserts only spaces whose slug is not taken', async () => {
    const space = uniqueSpace();
    await expect(repository.insertMissingBySlug([space])).resolves.toBe(1);
    await expect(repository.insertMissingBySlug([{ ...space, id: newId('space') }])).resolves.toBe(0);
  });

  it('lists spaces ordered by slug', async () => {
    const spaces = [uniqueSpace(), uniqueSpace()];
    await repository.insertMissingBySlug(spaces);
    const slugs = (await repository.listAll()).map((space) => space.slug);
    expect(slugs).toEqual([...slugs].sort());
    expect(slugs).toEqual(expect.arrayContaining(spaces.map((space) => space.slug)));
  });
});

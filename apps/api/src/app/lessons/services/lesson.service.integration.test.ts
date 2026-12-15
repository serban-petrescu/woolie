import { newId } from '@woolie/shared/utils/id.util';
import { inArray } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { useTestDatabase } from '../../common/test/test-database.fixture.ts';
import { lessonsTable } from '../entities/lesson.entity.ts';
import { DrizzleLessonUnitOfWork } from '../repositories/lesson-unit-of-work.repository.ts';
import { LessonService } from './lesson.service.ts';

const db = useTestDatabase();
const service = new LessonService(new DrizzleLessonUnitOfWork(db));

// Seed sync owns every active skill, so each test asserts on the versions of the names it used.
function uniqueSeed(label: string) {
  const name = `${label}-${newId('lesson').slice(4)}`;
  return { name, description: `Use for ${name}.`, bodyText: `Body of ${name}` };
}

async function versionsOf(...names: string[]) {
  const rows = await db.select().from(lessonsTable).where(inArray(lessonsTable.name, names));
  return rows.map((row) => ({ name: row.name, status: row.status, bodyText: row.bodyText }));
}

describe('LessonService seed sync against Postgres', () => {
  it('inserts new seeds and leaves unchanged ones alone', async () => {
    const seed = uniqueSeed('stable');

    await expect(service.syncSeedSkills([seed])).resolves.toMatchObject({ inserted: 1 });
    await expect(service.syncSeedSkills([seed])).resolves.toEqual({ inserted: 0, superseded: 0, retired: 0 });

    expect(await versionsOf(seed.name)).toEqual([{ name: seed.name, status: 'active', bodyText: seed.bodyText }]);
  });

  it('supersedes a changed seed and retires a removed one, keeping every version', async () => {
    const changed = uniqueSeed('changed');
    const removed = uniqueSeed('removed');
    await service.syncSeedSkills([changed, removed]);

    await service.syncSeedSkills([{ ...changed, bodyText: 'Revised body' }]);

    expect(await versionsOf(changed.name, removed.name)).toEqual(
      expect.arrayContaining([
        { name: changed.name, status: 'superseded', bodyText: changed.bodyText },
        { name: changed.name, status: 'active', bodyText: 'Revised body' },
        { name: removed.name, status: 'retired', bodyText: removed.bodyText },
      ]),
    );
    expect(await versionsOf(changed.name, removed.name)).toHaveLength(3);
  });

  it('refuses a second active version of the same name', async () => {
    const seed = uniqueSeed('unique');
    await service.syncSeedSkills([seed]);

    const duplicate = db.insert(lessonsTable).values({ id: newId('lesson'), kind: 'skill', status: 'active', ...seed });

    await expect(duplicate).rejects.toThrow();
  });

  it('serves exactly the active skills', async () => {
    const seed = uniqueSeed('served');
    await service.syncSeedSkills([seed]);

    const active = await service.active('skill');

    expect(active.filter((lesson) => lesson.name === seed.name)).toHaveLength(1);
    expect(active.every((lesson) => lesson.status === 'active')).toBe(true);
  });
});

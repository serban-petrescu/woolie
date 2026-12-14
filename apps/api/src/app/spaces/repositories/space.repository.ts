import { asc, eq } from 'drizzle-orm';

import type { DatabaseExecutor } from '../../common/models/database.model.ts';
import { spacesTable } from '../entities/space.entity.ts';
import type { SpaceRepositoryPort } from '../models/space-repository.model.ts';
import type { NewSpace, Space } from '../models/space.model.ts';

export class SpaceRepository implements SpaceRepositoryPort {
  private readonly db: DatabaseExecutor;

  constructor(db: DatabaseExecutor) {
    this.db = db;
  }

  listAll(): Promise<Space[]> {
    return this.db.select().from(spacesTable).orderBy(asc(spacesTable.slug));
  }

  async findBySlug(slug: string): Promise<Space | undefined> {
    const [row] = await this.db.select().from(spacesTable).where(eq(spacesTable.slug, slug)).limit(1);
    return row;
  }

  async insertMissingBySlug(spaces: NewSpace[]): Promise<number> {
    if (spaces.length === 0) {
      return 0;
    }
    const inserted = await this.db
      .insert(spacesTable)
      .values(spaces)
      .onConflictDoNothing({ target: spacesTable.slug })
      .returning({ id: spacesTable.id });
    return inserted.length;
  }
}

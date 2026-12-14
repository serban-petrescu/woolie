import type { NewSpace, Space } from './space.model.ts';

export interface SpaceRepositoryPort {
  listAll(): Promise<Space[]>;
  findBySlug(slug: string): Promise<Space | undefined>;
  // Resolves the number inserted; spaces whose slug already exists are left untouched.
  insertMissingBySlug(spaces: NewSpace[]): Promise<number>;
}

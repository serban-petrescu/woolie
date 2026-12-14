import { newId } from '@woolie/shared/utils/id.util';

import { NotFoundError } from '../../common/utils/errors.ts';
import { DEFAULT_SPACES } from '../constants/default-spaces.constant.ts';
import type { SpaceRepositoryPort } from '../models/space-repository.model.ts';
import type { Space } from '../models/space.model.ts';

export class SpaceService {
  private readonly spaceRepository: SpaceRepositoryPort;

  constructor(spaceRepository: SpaceRepositoryPort) {
    this.spaceRepository = spaceRepository;
  }

  list(): Promise<Space[]> {
    return this.spaceRepository.listAll();
  }

  async getBySlug(slug: string): Promise<Space> {
    const space = await this.spaceRepository.findBySlug(slug);
    if (!space) {
      throw new NotFoundError(`space ${slug} does not exist`);
    }
    return space;
  }

  // Idempotent: slugs that already exist keep their original owner.
  ensureDefaults(ownerUserId: string): Promise<number> {
    return this.spaceRepository.insertMissingBySlug(
      DEFAULT_SPACES.map((space) => ({ ...space, id: newId('space'), ownerUserId })),
    );
  }
}

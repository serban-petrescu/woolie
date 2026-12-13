import { newId } from '@woolie/shared/utils/id.util';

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

  ensureDefaults(): Promise<number> {
    return this.spaceRepository.insertMissingBySlug(DEFAULT_SPACES.map((space) => ({ ...space, id: newId('space') })));
  }
}

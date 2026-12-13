import type { SpaceResponse } from '@woolie/shared/api/spaces/models/space.model';

import type { Space } from '../models/space.model.ts';

export function toSpaceResponse(space: Space): SpaceResponse {
  return { id: space.id, slug: space.slug, name: space.name, description: space.description };
}

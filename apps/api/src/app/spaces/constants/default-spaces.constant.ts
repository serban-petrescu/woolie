import type { NewSpace } from '../models/space.model.ts';

export const DEFAULT_SPACE_SLUG = 'home';

// Created once, owned by the first person who signs in: the operator of this deployment.
export const DEFAULT_SPACES: readonly Pick<NewSpace, 'slug' | 'name' | 'description'>[] = [
  { slug: DEFAULT_SPACE_SLUG, name: 'Home', description: 'Everyday requests for the household.' },
  { slug: 'woolie', name: 'Woolie', description: 'Woolie building itself.' },
];

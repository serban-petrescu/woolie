import type { NewSpace } from '../models/space.model.ts';

export const DEFAULT_SPACES: readonly Omit<NewSpace, 'id'>[] = [
  { slug: 'personal', name: 'Personal', description: 'Default space for everyday requests.' },
  { slug: 'woolie', name: 'Woolie', description: 'Woolie building itself.' },
];

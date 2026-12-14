import type { UserResponse } from '@woolie/shared/api/users/models/user.model';

import type { UserProfile } from '../models/user.model.ts';

export function toUserResponse({ user, pii }: UserProfile): UserResponse {
  return { id: user.id, email: pii.email, displayName: pii.displayName };
}

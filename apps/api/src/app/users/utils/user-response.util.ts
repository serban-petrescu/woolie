import type { UserResponse } from '@woolie/shared/api/users/models/user.model';

import type { User } from '../models/user.model.ts';

export function toUserResponse(user: User): UserResponse {
  return { id: user.id, email: user.email, displayName: user.displayName };
}

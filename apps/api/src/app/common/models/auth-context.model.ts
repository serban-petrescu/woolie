import type { User } from '../../users/models/user.model.ts';

export interface AuthContext {
  user: User;
}

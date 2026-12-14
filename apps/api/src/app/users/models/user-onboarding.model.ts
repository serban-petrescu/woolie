import type { User } from './user.model.ts';

// Runs once, right after a person's first sign-in creates their user.
export interface UserOnboardingHook {
  onUserCreated(user: User): Promise<void>;
}

import type { UserOnboardingHook } from '../../users/models/user-onboarding.model.ts';
import type { User } from '../../users/models/user.model.ts';
import type { SpaceService } from './space.service.ts';

// The first person to sign in becomes the owner of the default spaces; later sign-ins change nothing.
export class SpaceOnboardingService implements UserOnboardingHook {
  private readonly spaceService: SpaceService;

  constructor(spaceService: SpaceService) {
    this.spaceService = spaceService;
  }

  async onUserCreated(user: User): Promise<void> {
    await this.spaceService.ensureDefaults(user.id);
  }
}

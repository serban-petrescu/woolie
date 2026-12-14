import { newId } from '@woolie/shared/utils/id.util';

import { NotFoundError } from '../../common/utils/errors.ts';
import type { Identity } from '../models/identity.model.ts';
import type { UserOnboardingHook } from '../models/user-onboarding.model.ts';
import type { UserRepositoryPort } from '../models/user-repository.model.ts';
import type { User, UserProfile } from '../models/user.model.ts';

export class UserService {
  private readonly userRepository: UserRepositoryPort;
  private readonly onboarding: UserOnboardingHook;

  constructor(userRepository: UserRepositoryPort, onboarding: UserOnboardingHook) {
    this.userRepository = userRepository;
    this.onboarding = onboarding;
  }

  async resolveFromIdentity(identity: Identity): Promise<User> {
    const existing = await this.userRepository.findByCognitoSub(identity.sub);
    if (existing) {
      return existing;
    }
    const userId = newId('user');
    const created = await this.userRepository.insertIfAbsent(
      { id: userId, cognitoSub: identity.sub },
      { userId, email: identity.email },
    );
    if (created) {
      await this.onboarding.onUserCreated(created);
      return created;
    }
    const raced = await this.userRepository.findByCognitoSub(identity.sub);
    if (!raced) {
      throw new Error('user could not be provisioned');
    }
    return raced;
  }

  async getProfile(user: User): Promise<UserProfile> {
    const pii = await this.userRepository.findPii(user.id);
    if (!pii) {
      throw new NotFoundError(`user ${user.id} has no profile`);
    }
    return { user, pii };
  }
}

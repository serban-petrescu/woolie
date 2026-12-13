import { newId } from '@woolie/shared/utils/id.util';

import type { Identity } from '../models/identity.model.ts';
import type { UserRepositoryPort } from '../models/user-repository.model.ts';
import type { User } from '../models/user.model.ts';

export class UserService {
  private readonly userRepository: UserRepositoryPort;

  constructor(userRepository: UserRepositoryPort) {
    this.userRepository = userRepository;
  }

  async resolveFromIdentity(identity: Identity): Promise<User> {
    const existing = await this.userRepository.findByCognitoSub(identity.sub);
    if (existing) {
      return existing;
    }
    const created = await this.userRepository.insertIfAbsent({
      id: newId('user'),
      cognitoSub: identity.sub,
      email: identity.email,
    });
    if (created) {
      return created;
    }
    const raced = await this.userRepository.findByCognitoSub(identity.sub);
    if (!raced) {
      throw new Error('user could not be provisioned');
    }
    return raced;
  }
}

import type { NewUser, User } from './user.model.ts';

export interface UserRepositoryPort {
  findByCognitoSub(cognitoSub: string): Promise<User | undefined>;
  // Resolves undefined when a concurrent sign-in already inserted the same identity.
  insertIfAbsent(user: NewUser): Promise<User | undefined>;
}

import type { NewUser, NewUserPii, User, UserPii } from './user.model.ts';

export interface UserRepositoryPort {
  findByCognitoSub(cognitoSub: string): Promise<User | undefined>;
  // Resolves undefined when a concurrent sign-in already inserted the same identity.
  insertIfAbsent(user: NewUser, pii: NewUserPii): Promise<User | undefined>;
  // Personal data is read only through this method, so every PII access is easy to find.
  findPii(userId: string): Promise<UserPii | undefined>;
}

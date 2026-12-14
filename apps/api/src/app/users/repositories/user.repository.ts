import { eq } from 'drizzle-orm';

import type { Database } from '../../common/models/database.model.ts';
import { userPiiTable } from '../entities/user-pii.entity.ts';
import { usersTable } from '../entities/user.entity.ts';
import type { UserRepositoryPort } from '../models/user-repository.model.ts';
import type { NewUser, NewUserPii, User, UserPii } from '../models/user.model.ts';

export class UserRepository implements UserRepositoryPort {
  private readonly db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  async findByCognitoSub(cognitoSub: string): Promise<User | undefined> {
    const [row] = await this.db.select().from(usersTable).where(eq(usersTable.cognitoSub, cognitoSub)).limit(1);
    return row;
  }

  insertIfAbsent(user: NewUser, pii: NewUserPii): Promise<User | undefined> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx.insert(usersTable).values(user).onConflictDoNothing().returning();
      if (row) {
        await tx.insert(userPiiTable).values({ ...pii, userId: row.id });
      }
      return row;
    });
  }

  async findPii(userId: string): Promise<UserPii | undefined> {
    const [row] = await this.db.select().from(userPiiTable).where(eq(userPiiTable.userId, userId)).limit(1);
    return row;
  }
}

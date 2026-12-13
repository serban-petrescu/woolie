import { eq } from 'drizzle-orm';

import type { DatabaseExecutor } from '../../common/models/database.model.ts';
import { usersTable } from '../entities/user.entity.ts';
import type { UserRepositoryPort } from '../models/user-repository.model.ts';
import type { NewUser, User } from '../models/user.model.ts';

export class UserRepository implements UserRepositoryPort {
  private readonly db: DatabaseExecutor;

  constructor(db: DatabaseExecutor) {
    this.db = db;
  }

  async findByCognitoSub(cognitoSub: string): Promise<User | undefined> {
    const [row] = await this.db.select().from(usersTable).where(eq(usersTable.cognitoSub, cognitoSub)).limit(1);
    return row;
  }

  async insertIfAbsent(user: NewUser): Promise<User | undefined> {
    const [row] = await this.db.insert(usersTable).values(user).onConflictDoNothing().returning();
    return row;
  }
}

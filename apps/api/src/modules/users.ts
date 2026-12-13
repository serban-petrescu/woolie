import { newId } from '@woolie/shared/ids';
import { eq } from 'drizzle-orm';

import type { Identity } from '../auth/cognito.ts';
import { type Database, transactionWithRetry } from '../db/client.ts';
import { spaces, users } from '../db/schema.ts';

export const DEFAULT_SPACES = [
  { slug: 'personal', name: 'Personal', description: 'Default space for everyday requests.' },
  { slug: 'woolie', name: 'Woolie', description: 'Woolie building itself.' },
] as const;

export type UserRow = typeof users.$inferSelect;

export async function resolveUser(db: Database, identity: Identity): Promise<UserRow> {
  const [existing] = await db.select().from(users).where(eq(users.cognitoSub, identity.sub)).limit(1);
  if (existing) {
    return existing;
  }
  return transactionWithRetry(db, async (tx) => {
    const [created] = await tx
      .insert(users)
      .values({ id: newId('user'), cognitoSub: identity.sub, email: identity.email })
      .onConflictDoNothing()
      .returning();
    await tx
      .insert(spaces)
      .values(DEFAULT_SPACES.map((space) => ({ id: newId('space'), ...space })))
      .onConflictDoNothing();
    if (created) {
      return created;
    }
    const [raced] = await tx.select().from(users).where(eq(users.cognitoSub, identity.sub)).limit(1);
    if (!raced) {
      throw new Error(`user ${identity.email} could not be provisioned`);
    }
    return raced;
  });
}

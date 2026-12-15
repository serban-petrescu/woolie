import { newId, newRootThreadId } from '@woolie/shared/utils/id.util';

import { spacesTable } from '../../spaces/entities/space.entity.ts';
import { tasksTable } from '../../tasks/entities/task.entity.ts';
import { messagesTable } from '../../threads/entities/message.entity.ts';
import { threadsTable } from '../../threads/entities/thread.entity.ts';
import { userPiiTable } from '../../users/entities/user-pii.entity.ts';
import { usersTable } from '../../users/entities/user.entity.ts';
import type { Database } from '../models/database.model.ts';

// Every fixture row gets fresh random ids, so integration test files never collide on the shared database.
export async function seedUser(db: Database): Promise<string> {
  const id = newId('user');
  await db.insert(usersTable).values({ id, cognitoSub: `sub-${id}` });
  await db.insert(userPiiTable).values({ userId: id, email: `${id}@example.test` });
  return id;
}

export async function seedSpace(db: Database, ownerUserId: string): Promise<string> {
  const id = newId('space');
  await db.insert(spacesTable).values({ id, ownerUserId, slug: `slug-${id}`, name: 'Test' });
  return id;
}

export async function seedThread(db: Database): Promise<{ threadId: string; userId: string }> {
  const userId = await seedUser(db);
  const spaceId = await seedSpace(db, userId);
  const threadId = newRootThreadId();
  await db.insert(threadsTable).values({ id: threadId, spaceId, ownerUserId: userId, originChannel: 'cli' });
  return { threadId, userId };
}

export async function seedHumanMessage(db: Database, threadId: string, authorUserId: string): Promise<string> {
  const id = newId('message');
  await db
    .insert(messagesTable)
    .values({ id, threadId, authorKind: 'human', authorUserId, sourceChannel: 'cli', bodyText: 'hi' });
  return id;
}

export async function seedTask(db: Database, threadId: string): Promise<string> {
  const id = newId('task');
  await db.insert(tasksTable).values({ id, threadId });
  return id;
}

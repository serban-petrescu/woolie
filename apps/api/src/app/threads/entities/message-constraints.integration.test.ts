import { newId } from '@woolie/shared/utils/id.util';
import { describe, expect, it } from 'vitest';

import { seedThread } from '../../common/test/seed.fixture.ts';
import { useTestDatabase } from '../../common/test/test-database.fixture.ts';
import { messagesTable } from './message.entity.ts';

const db = useTestDatabase();

// The constraints are the schema's guarantee, so each forbidden shape is proven to be rejected.
describe('core_messages constraints', () => {
  it.each([
    ['a human message without its author', { authorKind: 'human' as const, sourceChannel: 'cli' as const }],
    ['a human message without a channel', { authorKind: 'human' as const, withAuthor: true }],
    ['an agent message without its task', { authorKind: 'agent' as const }],
    ['an agent message that is claimed', { authorKind: 'agent' as const, authorTaskId: 'tsk_x', claimed: true }],
    ['a system message with a human author', { authorKind: 'system' as const, withAuthor: true }],
  ])('rejects %s', async (_label, shape) => {
    const { threadId, userId } = await seedThread(db);
    const insert = db.insert(messagesTable).values({
      id: newId('message'),
      threadId,
      authorKind: shape.authorKind,
      authorUserId: 'withAuthor' in shape ? userId : null,
      authorTaskId: 'authorTaskId' in shape ? shape.authorTaskId : null,
      sourceChannel: 'sourceChannel' in shape ? shape.sourceChannel : null,
      claimedByTaskId: 'claimed' in shape ? 'tsk_y' : null,
      bodyText: 'x',
    });
    await expect(insert).rejects.toThrow();
  });
});

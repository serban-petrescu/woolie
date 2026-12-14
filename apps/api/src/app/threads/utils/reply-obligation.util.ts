import type { Message } from '../models/message.model.ts';

// A turn started by a human owes that human a reply; turns started by the system may stay silent.
export function owesReply(batch: readonly Pick<Message, 'authorKind'>[]): boolean {
  return batch.some((message) => message.authorKind === 'human');
}

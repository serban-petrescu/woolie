import { HUMAN_MESSAGE_ROLES } from '../constants/thread.constant.ts';
import type { Message } from '../models/message.model.ts';

// A turn started by a human owes that human a reply; turns started by events or the system may stay silent.
export function owesReply(batch: readonly Pick<Message, 'role'>[]): boolean {
  return batch.some((message) => HUMAN_MESSAGE_ROLES.includes(message.role));
}

import { ORPCError } from '@orpc/server';

import { toLoggableError } from '../utils/error-log.util.ts';
import { ConflictError, InvalidArgumentsError, NotFoundError, UnauthorizedError } from '../utils/errors.ts';
import { getAppLogger } from '../utils/logger.util.ts';

const logger = getAppLogger('orpc-errors');

// Services throw domain errors; this is the one place they become HTTP statuses.
export function toOrpcError(error: unknown): unknown {
  if (error instanceof ORPCError) {
    return error;
  }
  if (error instanceof NotFoundError) {
    return new ORPCError('NOT_FOUND', { message: error.message });
  }
  if (error instanceof InvalidArgumentsError) {
    return new ORPCError('BAD_REQUEST', { message: error.message });
  }
  if (error instanceof ConflictError) {
    return new ORPCError('CONFLICT', { message: error.message });
  }
  if (error instanceof UnauthorizedError) {
    return new ORPCError('UNAUTHORIZED');
  }
  logger.error('unhandled procedure error', { error: toLoggableError(error) });
  return new ORPCError('INTERNAL_SERVER_ERROR');
}

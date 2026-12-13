export class UnauthorizedError extends Error {
  override readonly name = 'UnauthorizedError';
}

export class NotFoundError extends Error {
  override readonly name = 'NotFoundError';
}

export class InvalidArgumentsError extends Error {
  override readonly name = 'InvalidArgumentsError';
}

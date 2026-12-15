export class UnauthorizedError extends Error {
  override readonly name = 'UnauthorizedError';
}

export class NotFoundError extends Error {
  override readonly name = 'NotFoundError';
}

export class InvalidArgumentsError extends Error {
  override readonly name = 'InvalidArgumentsError';
}

// The request was valid when it was made, but the state it relied on has since changed.
export class ConflictError extends Error {
  override readonly name = 'ConflictError';
}

// Postgres puts row values in `detail` (e.g. "Key (email)=(x@y) already exists") and `where` can echo
// parameters, so those never reach logs. The message, SQLSTATE code, and stack are enough to diagnose.
const SAFE_DRIVER_FIELDS = ['code', 'severity', 'routine', 'table', 'column', 'constraint', 'schema'] as const;
const MAX_CAUSE_DEPTH = 5;

export interface LoggableError {
  name: string;
  message: string;
  stack?: string | undefined;
  driver?: Partial<Record<(typeof SAFE_DRIVER_FIELDS)[number], string>>;
  cause?: LoggableError;
}

export function toLoggableError(error: unknown, depth = 0): LoggableError {
  if (!(error instanceof Error)) {
    return { name: 'NonError', message: typeof error === 'string' ? error : 'non-error value thrown' };
  }
  const loggable: LoggableError = { name: error.name, message: error.message, stack: error.stack };
  const driver = pickDriverFields(error);
  if (driver) {
    loggable.driver = driver;
  }
  if (error.cause !== undefined && depth < MAX_CAUSE_DEPTH) {
    loggable.cause = toLoggableError(error.cause, depth + 1);
  }
  return loggable;
}

function pickDriverFields(error: Error): LoggableError['driver'] | undefined {
  const record = error as unknown as Record<string, unknown>;
  const picked: NonNullable<LoggableError['driver']> = {};
  for (const field of SAFE_DRIVER_FIELDS) {
    const value = record[field];
    if (typeof value === 'string') {
      picked[field] = value;
    }
  }
  return Object.keys(picked).length > 0 ? picked : undefined;
}

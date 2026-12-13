export const OCC_RETRY_MAX_ATTEMPTS = 4;
export const OCC_RETRY_BASE_DELAY_MS = 50;
export const OCC_RETRY_MAX_DELAY_MS = 2000;

// DSQL reports commit-time conflicts as OC000/OC001; plain Postgres reports a serialization failure.
export const OCC_ERROR_CODES: ReadonlySet<string> = new Set(['OC000', 'OC001', '40001']);

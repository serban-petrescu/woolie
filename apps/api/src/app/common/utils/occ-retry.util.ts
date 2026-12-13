import {
  OCC_ERROR_CODES,
  OCC_RETRY_BASE_DELAY_MS,
  OCC_RETRY_MAX_ATTEMPTS,
  OCC_RETRY_MAX_DELAY_MS,
} from '../constants/occ-retry.constant.ts';

export function isOccConflict(error: unknown): boolean {
  for (let current: unknown = error; current instanceof Error || isRecord(current); current = causeOf(current)) {
    const code = (current as { code?: unknown }).code;
    if (typeof code === 'string' && OCC_ERROR_CODES.has(code)) {
      return true;
    }
  }
  return false;
}

export async function withOccRetry<T>(work: () => Promise<T>, maxAttempts = OCC_RETRY_MAX_ATTEMPTS): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await work();
    } catch (error) {
      if (attempt >= maxAttempts || !isOccConflict(error)) {
        throw error;
      }
      await sleep(backoffMs(attempt));
    }
  }
}

function backoffMs(attempt: number): number {
  const ceiling = Math.min(OCC_RETRY_BASE_DELAY_MS * 2 ** (attempt - 1), OCC_RETRY_MAX_DELAY_MS);
  // Equal jitter keeps retries from re-colliding in lockstep.
  return ceiling / 2 + Math.random() * (ceiling / 2);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function causeOf(value: unknown): unknown {
  return isRecord(value) ? value.cause : undefined;
}

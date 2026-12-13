import { TOKEN_EXPIRY_SKEW_MS } from '../constants/oauth.constant.ts';

export function expiresAtFrom(expiresInSeconds: number, now = Date.now()): number {
  return now + expiresInSeconds * 1000 - TOKEN_EXPIRY_SKEW_MS;
}

export function isExpired(expiresAt: number, now = Date.now()): boolean {
  return now >= expiresAt;
}

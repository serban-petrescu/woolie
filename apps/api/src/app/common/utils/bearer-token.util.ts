const BEARER_PATTERN = /^Bearer\s+(\S+)$/i;

export function readBearerToken(authorization: string | null | undefined): string | undefined {
  return BEARER_PATTERN.exec(authorization ?? '')?.[1];
}

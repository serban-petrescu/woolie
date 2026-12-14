// Longer than the worker job's timeout, so a token never expires mid-turn.
export const TASK_TOKEN_TTL_SECONDS = 90 * 60;
export const TASK_TOKEN_ISSUER = 'woolie';
export const TASK_TOKEN_AUDIENCE = 'woolie-agent';

export const GITHUB_OIDC_ISSUER = 'https://token.actions.githubusercontent.com';
export const GITHUB_OIDC_JWKS_URL = `${GITHUB_OIDC_ISSUER}/.well-known/jwks`;

export const SESSION_URL_TTL_SECONDS = 60 * 60;

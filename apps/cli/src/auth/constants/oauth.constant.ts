export const CALLBACK_TIMEOUT_MS = 180_000;
export const OAUTH_SCOPES = 'openid email profile';
// Refresh a minute early so a token never expires mid-request.
export const TOKEN_EXPIRY_SKEW_MS = 60_000;

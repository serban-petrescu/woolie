export const GITHUB_API_URL = 'https://api.github.com';
export const GITHUB_API_VERSION = '2026-03-10';

// GitHub allows app JWTs up to 10 minutes; a minute of backdating absorbs clock skew.
export const GITHUB_APP_JWT_TTL_SECONDS = 9 * 60;
export const GITHUB_APP_JWT_BACKDATE_SECONDS = 60;

// The agent's token can change code and talk on PRs and issues, but never edit workflows or dispatch runs.
export const AGENT_INSTALLATION_PERMISSIONS = {
  contents: 'write',
  pull_requests: 'write',
  issues: 'write',
  metadata: 'read',
} as const;

export const DISPATCH_INSTALLATION_PERMISSIONS = { actions: 'write' } as const;

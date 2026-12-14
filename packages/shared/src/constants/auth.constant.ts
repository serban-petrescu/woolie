// The CLI listens here for the OAuth redirect; the Cognito client must register the same URL.
export const CLI_CALLBACK_PORT = 53682;
export const CLI_CALLBACK_PATH = '/callback';
export const CLI_CALLBACK_URL = `http://localhost:${String(CLI_CALLBACK_PORT)}${CLI_CALLBACK_PATH}`;

// The audience a worker requests its GitHub OIDC token for; scoping it per environment keeps a token
// minted for one deployment from being accepted by another.
export function githubOidcAudience(envName: string): string {
  return `woolie-${envName}`;
}

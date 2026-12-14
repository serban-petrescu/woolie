// The provider id Pi sees for the deployment's model gateway.
export const GATEWAY_PROVIDER_ID = 'gateway';

// Conservative defaults for an unknown OpenAI-compatible model; compaction keys off the context window.
export const DEFAULT_CONTEXT_WINDOW = 200_000;
export const DEFAULT_MAX_OUTPUT_TOKENS = 32_000;

// Flush agent events to the API at most this often, so a crash loses at most a few seconds of transcript.
export const LOG_FLUSH_INTERVAL_MS = 5_000;
export const LOG_BATCH_SIZE = 200;

// Environment variables the agent's shell must never see: credentials of the runner and of GitHub.
export const SCRUBBED_ENV_PREFIXES = ['ACTIONS_', 'GITHUB_TOKEN', 'RUNNER_TOKEN', 'AWS_'] as const;
export const SCRUBBED_ENV_NAMES = [
  'ACTIONS_ID_TOKEN_REQUEST_URL',
  'ACTIONS_ID_TOKEN_REQUEST_TOKEN',
  'ACTIONS_RUNTIME_TOKEN',
] as const;

export const REPLY_REPROMPT =
  'You owe the person who wrote to you a reply and have not sent one. Send it now with `wai reply`, then stop.';
export const REPLY_FALLBACK_NOTICE = 'Woolie finished this turn without replying. Reply to ask it to try again.';

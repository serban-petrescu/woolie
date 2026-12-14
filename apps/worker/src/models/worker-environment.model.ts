import { z } from 'zod';

// Read once at startup, before anything is scrubbed from the environment the agent's shell inherits.
export const launcherEnvironmentSchema = z.object({
  WOOLIE_API_URL: z.url(),
  WOOLIE_ENV: z.string().min(2),
  WOOLIE_TASK_ID: z.string().min(1),
  WOOLIE_WORKDIR: z.string().min(1),
  ACTIONS_ID_TOKEN_REQUEST_URL: z.url(),
  ACTIONS_ID_TOKEN_REQUEST_TOKEN: z.string().min(1),
});

export type LauncherEnvironment = z.infer<typeof launcherEnvironmentSchema>;

// What `wai` needs inside the agent's shell: the API and the task token, nothing else.
export const waiEnvironmentSchema = z.object({
  WOOLIE_API_URL: z.url(),
  WOOLIE_TASK_TOKEN: z.string().min(1),
});

export type WaiEnvironment = z.infer<typeof waiEnvironmentSchema>;

import { githubOidcAudience } from '@woolie/shared/constants/auth.constant';
import { join } from 'node:path';

import { launcherEnvironmentSchema } from './models/worker-environment.model.ts';
import { createAgentApiClient } from './services/agent-api-client.service.ts';
import { configureGit } from './services/git-identity.service.ts';
import { requestGithubOidcToken } from './services/github-oidc.service.ts';
import { TurnRunnerService } from './services/turn-runner.service.ts';
import { scrubEnvironment } from './utils/scrub-environment.util.ts';

// Runs one task inside a GitHub Actions job. Prints only lifecycle lines: transcripts go to CloudWatch.
async function main(): Promise<void> {
  const env = launcherEnvironmentSchema.parse(process.env);
  console.log(`woolie: starting task ${env.WOOLIE_TASK_ID}`);

  const oidcToken = await requestGithubOidcToken(
    env.ACTIONS_ID_TOKEN_REQUEST_URL,
    env.ACTIONS_ID_TOKEN_REQUEST_TOKEN,
    githubOidcAudience(env.WOOLIE_ENV),
  );
  // From here on, nothing in this process can mint another identity token.
  scrubEnvironment(process.env);

  const { taskToken } = await createAgentApiClient(env.WOOLIE_API_URL).exchangeGithubOidc({
    taskId: env.WOOLIE_TASK_ID,
    oidcToken,
  });
  const client = createAgentApiClient(env.WOOLIE_API_URL, taskToken);
  const current = await client.currentTask();

  // `wai` and `gh` in the agent's shell act as this task and as the App, with scoped short-lived tokens.
  process.env.WOOLIE_TASK_TOKEN = taskToken;
  process.env.GH_TOKEN = current.github.token;
  configureGit(env.WOOLIE_WORKDIR, current.github);

  await new TurnRunnerService({
    client,
    current,
    workdir: env.WOOLIE_WORKDIR,
    agentDir: join(env.WOOLIE_WORKDIR, '..', '.woolie-agent'),
    skillsDir: join(import.meta.dirname, '..', 'skills'),
  }).run();
  console.log(`woolie: task ${env.WOOLIE_TASK_ID} finished`);
}

main().catch((error: unknown) => {
  console.error(`woolie: task failed: ${error instanceof Error ? error.message : 'unknown error'}`);
  process.exitCode = 1;
});

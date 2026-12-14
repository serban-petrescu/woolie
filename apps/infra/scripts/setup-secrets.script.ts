// Writes the deployment's secrets to SSM. Values come from flags or files, never from this repository,
// so anyone can point their own Woolie at their own GitHub App, repository, and model gateway.
import { PutParameterCommand, SSMClient } from '@aws-sdk/client-ssm';
import { SECRET_NAMES, type SecretName, secretParameterName } from '@woolie/shared/constants/secret.constant';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const USAGE = `Usage: pnpm --filter @woolie/infra setup-secrets --env <env> --region <region> [secrets...]

  --github-app-id <id> --github-app-key-file <pem>
  --github-owner <login> --github-repo <name> --github-repo-id <id>
      --github-installation-id <id> --github-app-slug <slug> --github-bot-user-id <id>
      [--github-workflow woolie-worker.yml] [--github-ref main]
  --model-gateway-key-file <file> --model-gateway-base-url <url> --smart-model <model id>
  --rotate-task-token-key

Only the groups you pass are written; others are left untouched.`;

const { values } = parseArgs({
  options: {
    env: { type: 'string' },
    region: { type: 'string' },
    'github-app-id': { type: 'string' },
    'github-app-key-file': { type: 'string' },
    'github-owner': { type: 'string' },
    'github-repo': { type: 'string' },
    'github-repo-id': { type: 'string' },
    'github-installation-id': { type: 'string' },
    'github-app-slug': { type: 'string' },
    'github-bot-user-id': { type: 'string' },
    'github-workflow': { type: 'string', default: 'woolie-worker.yml' },
    'github-ref': { type: 'string', default: 'main' },
    'model-gateway-key-file': { type: 'string' },
    'model-gateway-base-url': { type: 'string' },
    'smart-model': { type: 'string' },
    'rotate-task-token-key': { type: 'boolean', default: false },
  },
});

if (!values.env || !values.region) {
  console.error(USAGE);
  process.exit(2);
}
const envName = values.env;
const ssm = new SSMClient({ region: values.region });

async function writeSecret(name: SecretName, value: Record<string, unknown>): Promise<void> {
  const parameterName = secretParameterName(envName, name);
  await ssm.send(
    new PutParameterCommand({
      Name: parameterName,
      Type: 'SecureString',
      Overwrite: true,
      Value: JSON.stringify(value),
    }),
  );
  console.log(`wrote ${parameterName}`);
}

function readTrimmed(path: string): string {
  return readFileSync(path, 'utf8').trim();
}

function requireAll<TKey extends string>(
  group: string,
  entries: Record<TKey, string | undefined>,
): Record<TKey, string> {
  const result = {} as Record<TKey, string>;
  const missing: string[] = [];
  for (const key of Object.keys(entries) as TKey[]) {
    const value = entries[key];
    if (value) {
      result[key] = value;
    } else {
      missing.push(key);
    }
  }
  if (missing.length > 0) {
    throw new Error(`${group} needs: ${missing.join(', ')}`);
  }
  return result;
}

if (values['github-app-id'] || values['github-app-key-file']) {
  const { appId, keyFile } = requireAll('github app', {
    appId: values['github-app-id'],
    keyFile: values['github-app-key-file'],
  });
  await writeSecret(SECRET_NAMES.githubApp, { appId, privateKey: readTrimmed(keyFile) });
}

if (values['github-repo']) {
  const bot = requireAll('github bot identity', {
    slug: values['github-app-slug'],
    botUserId: values['github-bot-user-id'],
  });
  await writeSecret(SECRET_NAMES.githubWorker, {
    bot,
    ...requireAll('github worker', {
      owner: values['github-owner'],
      repository: values['github-repo'],
      repositoryId: values['github-repo-id'],
      installationId: values['github-installation-id'],
      workflow: values['github-workflow'],
      ref: values['github-ref'],
    }),
  });
}

if (values['model-gateway-key-file']) {
  const { keyFile, baseUrl, smartModel } = requireAll('model gateway', {
    keyFile: values['model-gateway-key-file'],
    baseUrl: values['model-gateway-base-url'],
    smartModel: values['smart-model'],
  });
  await writeSecret(SECRET_NAMES.modelGateway, { apiKey: readTrimmed(keyFile), baseUrl, smartModel });
}

if (values['rotate-task-token-key']) {
  await writeSecret(SECRET_NAMES.taskToken, { signingKey: randomBytes(48).toString('base64url') });
}

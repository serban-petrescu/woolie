import type { EnvironmentConfig } from '../models/environment-config.model.ts';

const PERSISTENT_ENV_NAMES: ReadonlySet<string> = new Set(['dev', 'prod']);
const EPHEMERAL_ENV_NAME = /^pr\d+$/;

export interface EnvironmentInputs {
  stage: string;
  envName: string;
  // No account or region is baked into the code: each deployment supplies its own.
  account: string | undefined;
  region: string | undefined;
}

export function resolveEnvironment({ stage, envName, account, region }: EnvironmentInputs): EnvironmentConfig {
  if (!account || !region) {
    throw new Error('the target account and region must come from CDK context or the active AWS credentials');
  }
  const persistent = PERSISTENT_ENV_NAMES.has(envName);
  if (!persistent && !EPHEMERAL_ENV_NAME.test(envName)) {
    throw new Error(`environment ${envName} is neither persistent nor an ephemeral pr<N> environment`);
  }
  return { stage, envName, account, region, persistent };
}

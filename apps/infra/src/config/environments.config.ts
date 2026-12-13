import type { EnvironmentConfig, StageConfig } from '../models/environment-config.model.ts';

const STAGES: Record<string, StageConfig> = {
  dev: { stage: 'dev', account: '195408554582', region: 'eu-central-1' },
};

const PERSISTENT_ENV_NAMES: ReadonlySet<string> = new Set(['dev', 'prod']);
const EPHEMERAL_ENV_NAME = /^pr\d+$/;

export function resolveEnvironment(stage: string, envName: string): EnvironmentConfig {
  const stageConfig = STAGES[stage];
  if (!stageConfig) {
    throw new Error(`unknown stage ${stage}`);
  }
  const persistent = PERSISTENT_ENV_NAMES.has(envName);
  if (!persistent && !EPHEMERAL_ENV_NAME.test(envName)) {
    throw new Error(`environment ${envName} is neither persistent nor an ephemeral pr<N> environment`);
  }
  return { ...stageConfig, envName, persistent };
}

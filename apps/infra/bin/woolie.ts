import { App, Tags } from 'aws-cdk-lib';

import { AppStack } from '../src/app.stack.ts';
import { SharedStack } from '../src/shared.stack.ts';

const ACCOUNTS: Record<string, string> = {
  dev: '195408554582',
};
const REGION = 'eu-central-1';
const PERSISTENT_ENVS = new Set(['dev', 'prod']);

const app = new App();
const stage = String(app.node.tryGetContext('stage') ?? 'dev');
const envName = String(app.node.tryGetContext('env') ?? stage);
const account = ACCOUNTS[stage];
if (!account) {
  throw new Error(`unknown stage ${stage}`);
}
const env = { account, region: REGION };

Tags.of(app).add('project', 'woolie');
Tags.of(app).add('woolie:env', envName);

const shared = new SharedStack(app, `WoolieShared-${stage}`, {
  env,
  stage,
  domainPrefix: `woolie-${stage}-${account}`,
});

new AppStack(app, `WoolieApp-${envName}`, {
  env,
  stage: envName,
  userPool: shared.userPool,
  cognitoDomainUrl: shared.domainUrl,
  persistent: PERSISTENT_ENVS.has(envName),
});

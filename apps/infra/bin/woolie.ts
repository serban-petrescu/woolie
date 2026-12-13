import { App, Tags } from 'aws-cdk-lib';

import { resolveEnvironment } from '../src/config/environments.config.ts';
import { ENV_TAG, PROJECT_NAME, PROJECT_TAG, appStackName, sharedStackName } from '../src/constants/naming.constant.ts';
import { AppStack } from '../src/stacks/app.stack.ts';
import { SharedStack } from '../src/stacks/shared.stack.ts';

const app = new App();
const stage = String(app.node.tryGetContext('stage') ?? 'dev');
const config = resolveEnvironment(stage, String(app.node.tryGetContext('env') ?? stage));
const env = { account: config.account, region: config.region };

Tags.of(app).add(PROJECT_TAG, PROJECT_NAME);
Tags.of(app).add(ENV_TAG, config.envName);

const shared = new SharedStack(app, sharedStackName(config.stage), { env, config });

new AppStack(app, appStackName(config.envName), {
  env,
  config,
  userPool: shared.identity.userPool,
  cognitoDomainUrl: shared.identity.domainUrl,
});

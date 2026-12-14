import { App, Stack, aws_cognito as cognito } from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { beforeAll, describe, expect, it } from 'vitest';

import { resolveEnvironment } from '../config/environments.config.ts';
import { AppStack } from './app.stack.ts';

function synthesize(envName: string): Template {
  const app = new App();
  const env = { account: '123456789012', region: 'eu-central-1' };
  const poolStack = new Stack(app, 'Pool', { env });
  const userPool = new cognito.UserPool(poolStack, 'Pool');
  const stack = new AppStack(app, `App-${envName}`, {
    env,
    config: resolveEnvironment({ stage: 'dev', envName, ...env }),
    userPool,
    cognitoDomainUrl: 'https://woolie.auth.eu-central-1.amazoncognito.com',
  });
  return Template.fromStack(stack);
}

describe('AppStack', () => {
  let dev: Template;
  let ephemeral: Template;

  beforeAll(() => {
    dev = synthesize('dev');
    ephemeral = synthesize('pr7');
  }, 120_000);

  it('protects persistent databases and lets ephemeral ones go', () => {
    dev.hasResource('AWS::DSQL::Cluster', {
      Properties: { DeletionProtectionEnabled: true },
      DeletionPolicy: 'Retain',
    });
    ephemeral.hasResource('AWS::DSQL::Cluster', {
      Properties: { DeletionProtectionEnabled: false },
      DeletionPolicy: 'Delete',
    });
  });

  it('runs every function on Node 26 arm64', () => {
    const functions = dev.findResources('AWS::Lambda::Function', {
      Properties: { Handler: 'index.handler' },
    });
    expect(Object.keys(functions).length).toBeGreaterThanOrEqual(2);
    for (const resource of Object.values(functions)) {
      expect(resource.Properties).toMatchObject({ Runtime: 'nodejs26.x', Architectures: ['arm64'] });
    }
  });

  it('gives only the migration runner admin database access', () => {
    const statements = Object.values(dev.findResources('AWS::IAM::Policy')).flatMap(
      (policy) =>
        (policy.Properties as { PolicyDocument: { Statement: { Action: string }[] } }).PolicyDocument.Statement,
    );
    const adminGrants = statements.filter((statement) => statement.Action === 'dsql:DbConnectAdmin');
    expect(adminGrants).toHaveLength(1);
  });

  it('connects the API as the least-privilege app role', () => {
    dev.hasResourceProperties('AWS::Lambda::Function', {
      Environment: { Variables: Match.objectLike({ DB_USER: 'woolie_app', DB_ENGINE: 'dsql' }) },
    });
  });

  it('exposes the API through a function URL', () => {
    dev.hasResourceProperties('AWS::Lambda::Url', { AuthType: 'NONE' });
  });

  it("lets the API read only its own environment's secrets", () => {
    const statements = Object.values(dev.findResources('AWS::IAM::Policy')).flatMap(
      (policy) =>
        (policy.Properties as { PolicyDocument: { Statement: { Action: unknown; Resource: unknown }[] } })
          .PolicyDocument.Statement,
    );
    const ssmRead = statements.find((statement) => JSON.stringify(statement.Action).includes('ssm:GetParameter'));
    expect(JSON.stringify(ssmRead?.Resource)).toContain(':parameter/woolie/dev/*');
  });

  it('migrates the database before the API code changes', () => {
    const trigger = Object.keys(dev.findResources('Custom::Trigger'))[0] ?? '';
    const apiFunction = Object.entries(dev.findResources('AWS::Lambda::Function')).find(([logicalId]) =>
      logicalId.startsWith('ApiHandlerFunction'),
    );
    expect(apiFunction?.[1].DependsOn).toContain(trigger);
  });
});

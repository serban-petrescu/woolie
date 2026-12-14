import { APP_DATABASE_ROLE } from '@woolie/shared/constants/database.constant';
import type { aws_cognito as cognito } from 'aws-cdk-lib';
import { Stack, type StackProps, aws_iam as iam } from 'aws-cdk-lib';
import type { Construct } from 'constructs';

import { Api } from '../constructs/api.construct.ts';
import { Database } from '../constructs/database.construct.ts';
import { SecretsAccess } from '../constructs/secrets-access.construct.ts';
import { Storage } from '../constructs/storage.construct.ts';
import type { EnvironmentConfig } from '../models/environment-config.model.ts';

export interface AppStackProps extends StackProps {
  config: EnvironmentConfig;
  userPool: cognito.IUserPool;
  cognitoDomainUrl: string;
}

export class AppStack extends Stack {
  constructor(scope: Construct, id: string, props: AppStackProps) {
    super(scope, id, props);
    const { config } = props;

    const apiRole = new iam.Role(this, 'ApiRole', {
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      managedPolicies: [iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSLambdaBasicExecutionRole')],
    });

    const database = new Database(this, 'Database', { persistent: config.persistent, appRole: apiRole });
    const storage = new Storage(this, 'Storage', { persistent: config.persistent });
    new SecretsAccess(this, 'SecretsAccess', { envName: config.envName, readers: [apiRole] });
    const api = new Api(this, 'Api', {
      envName: config.envName,
      role: apiRole,
      userPool: props.userPool,
      cognitoDomainUrl: props.cognitoDomainUrl,
      databaseEndpoint: database.endpoint,
      databaseUser: APP_DATABASE_ROLE,
      sessionBucket: storage.bucket,
    });
    // New API code must never run against a schema it does not know yet.
    database.migration.executeBefore(api.handler);
  }
}

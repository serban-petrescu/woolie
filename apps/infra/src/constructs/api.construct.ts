import { CLI_CALLBACK_URL } from '@woolie/shared/constants/auth.constant';
import { SESSION_KEY_PREFIX } from '@woolie/shared/constants/session.constant';
import type { aws_iam as iam, aws_s3 as s3 } from 'aws-cdk-lib';
import {
  CfnOutput,
  Duration,
  RemovalPolicy,
  aws_cognito as cognito,
  aws_lambda as lambda,
  aws_logs as logs,
} from 'aws-cdk-lib';
import { Construct } from 'constructs';

import { WoolieFunction } from './woolie-function.construct.ts';

export interface ApiProps {
  envName: string;
  role: iam.IRole;
  userPool: cognito.IUserPool;
  cognitoDomainUrl: string;
  databaseEndpoint: string;
  databaseUser: string;
  sessionBucket: s3.IBucket;
}

export class Api extends Construct {
  readonly url: string;
  readonly handler: WoolieFunction;

  constructor(scope: Construct, id: string, props: ApiProps) {
    super(scope, id);

    const cliClient = this.createCliClient(props);
    // Agent transcripts, one stream per task; the API writes them on behalf of credential-less workers.
    const agentLogs = new logs.LogGroup(this, 'AgentLogs', {
      retention: logs.RetentionDays.THREE_MONTHS,
      removalPolicy: RemovalPolicy.DESTROY,
    });
    agentLogs.grantWrite(props.role);
    agentLogs.grant(props.role, 'logs:CreateLogStream');
    props.sessionBucket.grantReadWrite(props.role, `${SESSION_KEY_PREFIX}/*`);

    const api = new WoolieFunction(this, 'Handler', {
      entrypoint: 'api-handler.lambda.ts',
      role: props.role,
      timeout: Duration.seconds(29),
      environment: {
        WOOLIE_ENV: props.envName,
        DB_ENGINE: 'dsql',
        DB_HOST: props.databaseEndpoint,
        DB_USER: props.databaseUser,
        COGNITO_USER_POOL_ID: props.userPool.userPoolId,
        COGNITO_CLIENT_ID: cliClient.userPoolClientId,
        COGNITO_DOMAIN: props.cognitoDomainUrl,
        SESSION_BUCKET: props.sessionBucket.bucketName,
        AGENT_LOG_GROUP: agentLogs.logGroupName,
      },
    });
    // Auth is enforced in the handler; the URL itself is public so the CLI can reach it directly.
    this.handler = api;
    this.url = api.function.addFunctionUrl({ authType: lambda.FunctionUrlAuthType.NONE }).url;

    new CfnOutput(this, 'Url', { key: 'ApiUrl', value: this.url });
  }

  private createCliClient(props: ApiProps): cognito.UserPoolClient {
    const client = new cognito.UserPoolClient(this, 'CliClient', {
      userPool: props.userPool,
      userPoolClientName: `woolie-cli-${props.envName}`,
      generateSecret: false,
      authFlows: { user: true },
      oAuth: {
        flows: { authorizationCodeGrant: true },
        scopes: [cognito.OAuthScope.OPENID, cognito.OAuthScope.EMAIL, cognito.OAuthScope.PROFILE],
        callbackUrls: [CLI_CALLBACK_URL],
        logoutUrls: [CLI_CALLBACK_URL],
      },
      supportedIdentityProviders: [cognito.UserPoolClientIdentityProvider.COGNITO],
      idTokenValidity: Duration.hours(1),
      refreshTokenValidity: Duration.days(30),
      preventUserExistenceErrors: true,
    });
    new cognito.CfnManagedLoginBranding(this, 'CliBranding', {
      userPoolId: props.userPool.userPoolId,
      clientId: client.userPoolClientId,
      useCognitoProvidedValues: true,
    });
    return client;
  }
}

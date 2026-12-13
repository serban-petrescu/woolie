import {
  CfnOutput,
  Duration,
  RemovalPolicy,
  Stack,
  type StackProps,
  aws_cognito as cognito,
  aws_dsql as dsql,
  aws_iam as iam,
  aws_lambda as lambda,
  aws_logs as logs,
  aws_lambda_nodejs as nodejs,
  aws_s3 as s3,
  triggers,
} from 'aws-cdk-lib';
import type { Construct } from 'constructs';
import { join } from 'node:path';

const API_ROOT = join(import.meta.dirname, '..', '..', 'api');
const CLI_CALLBACK_URL = 'http://localhost:53682/callback';
const APP_DB_ROLE = 'woolie_app';

export interface AppStackProps extends StackProps {
  env: { account: string; region: string };
  stage: string;
  userPool: cognito.IUserPool;
  cognitoDomainUrl: string;
  persistent: boolean;
}

export class AppStack extends Stack {
  constructor(scope: Construct, id: string, props: AppStackProps) {
    super(scope, id, props);

    const removalPolicy = props.persistent ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY;

    const cluster = new dsql.CfnCluster(this, 'Database', {
      deletionProtectionEnabled: props.persistent,
    });
    cluster.applyRemovalPolicy(removalPolicy);
    const clusterArn = `arn:aws:dsql:${this.region}:${this.account}:cluster/${cluster.attrIdentifier}`;
    const endpoint = `${cluster.attrIdentifier}.dsql.${this.region}.on.aws`;

    new s3.Bucket(this, 'Data', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      removalPolicy,
      autoDeleteObjects: !props.persistent,
    });

    const cliClient = new cognito.UserPoolClient(this, 'CliClient', {
      userPool: props.userPool,
      userPoolClientName: `woolie-cli-${props.stage}`,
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
      clientId: cliClient.userPoolClientId,
      useCognitoProvidedValues: true,
    });

    const apiRole = new iam.Role(this, 'ApiRole', {
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      managedPolicies: [iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSLambdaBasicExecutionRole')],
    });
    apiRole.addToPolicy(new iam.PolicyStatement({ actions: ['dsql:DbConnect'], resources: [clusterArn] }));

    const api = this.nodeFunction('Api', 'src/entrypoints/api.lambda.ts', {
      role: apiRole,
      memorySize: 512,
      timeout: Duration.seconds(29),
      environment: {
        WOOLIE_ENV: props.stage,
        DSQL_ENDPOINT: endpoint,
        DSQL_USER: APP_DB_ROLE,
        COGNITO_USER_POOL_ID: props.userPool.userPoolId,
        COGNITO_CLIENT_ID: cliClient.userPoolClientId,
        COGNITO_DOMAIN: props.cognitoDomainUrl,
      },
    });
    const apiUrl = api.addFunctionUrl({ authType: lambda.FunctionUrlAuthType.NONE });

    const migrate = this.nodeFunction('Migrate', 'src/entrypoints/migrate.lambda.ts', {
      memorySize: 512,
      timeout: Duration.minutes(10),
      environment: {
        DSQL_ENDPOINT: endpoint,
        APP_DB_ROLE,
        APP_IAM_ROLE_ARN: apiRole.roleArn,
      },
      commandHooks: {
        beforeBundling: () => [],
        beforeInstall: () => [],
        afterBundling: (inputDir, outputDir) => [`cp -r "${inputDir}/apps/api/drizzle" "${outputDir}/drizzle"`],
      },
    });
    migrate.addToRolePolicy(new iam.PolicyStatement({ actions: ['dsql:DbConnectAdmin'], resources: [clusterArn] }));

    new triggers.Trigger(this, 'MigrateOnDeploy', {
      handler: migrate,
      executeOnHandlerChange: true,
      timeout: Duration.minutes(10),
      invocationType: triggers.InvocationType.REQUEST_RESPONSE,
    });

    new CfnOutput(this, 'ApiUrl', { value: apiUrl.url });
    new CfnOutput(this, 'DatabaseEndpoint', { value: endpoint });
  }

  private nodeFunction(
    id: string,
    entry: string,
    props: Partial<nodejs.NodejsFunctionProps> & { commandHooks?: nodejs.ICommandHooks },
  ): nodejs.NodejsFunction {
    const { commandHooks, ...rest } = props;
    return new nodejs.NodejsFunction(this, id, {
      entry: join(API_ROOT, entry),
      projectRoot: join(API_ROOT, '..', '..'),
      depsLockFilePath: join(API_ROOT, '..', '..', 'pnpm-lock.yaml'),
      runtime: lambda.Runtime.NODEJS_26_X,
      architecture: lambda.Architecture.ARM_64,
      logGroup: new logs.LogGroup(this, `${id}Logs`, {
        retention: logs.RetentionDays.ONE_MONTH,
        removalPolicy: RemovalPolicy.DESTROY,
      }),
      bundling: {
        format: nodejs.OutputFormat.ESM,
        target: 'node26',
        minify: true,
        sourceMap: true,
        // ESM bundles need a real require() for CommonJS dependencies that call it dynamically.
        banner: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
        ...(commandHooks ? { commandHooks } : {}),
      },
      ...rest,
    });
  }
}

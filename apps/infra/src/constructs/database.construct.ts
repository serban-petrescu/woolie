import { Duration, RemovalPolicy, Stack, aws_dsql as dsql, aws_iam as iam, triggers } from 'aws-cdk-lib';
import { Construct } from 'constructs';

import { WoolieFunction } from './woolie-function.construct.ts';

export interface DatabaseProps {
  persistent: boolean;
  // Mapped onto the least-privilege app database role during migration.
  appRole: iam.IRole;
}

export class Database extends Construct {
  readonly endpoint: string;
  readonly migration: triggers.Trigger;
  private readonly clusterArn: string;

  constructor(scope: Construct, id: string, props: DatabaseProps) {
    super(scope, id);
    const { region, account } = Stack.of(this);

    const cluster = new dsql.CfnCluster(this, 'Cluster', { deletionProtectionEnabled: props.persistent });
    cluster.applyRemovalPolicy(props.persistent ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY);
    this.clusterArn = `arn:aws:dsql:${region}:${account}:cluster/${cluster.attrIdentifier}`;
    this.endpoint = `${cluster.attrIdentifier}.dsql.${region}.on.aws`;

    this.grantConnect(props.appRole);
    this.migration = this.createMigrationRunner(props.appRole);
  }

  grantConnect(role: iam.IRole): void {
    iam.Grant.addToPrincipal({ grantee: role, actions: ['dsql:DbConnect'], resourceArns: [this.clusterArn] });
  }

  private createMigrationRunner(appRole: iam.IRole): triggers.Trigger {
    const role = new iam.Role(this, 'MigrationRole', {
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      managedPolicies: [iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSLambdaBasicExecutionRole')],
    });
    iam.Grant.addToPrincipal({ grantee: role, actions: ['dsql:DbConnectAdmin'], resourceArns: [this.clusterArn] });

    const runner = new WoolieFunction(this, 'MigrationRunner', {
      entrypoint: 'migration-runner.lambda.ts',
      role,
      timeout: Duration.minutes(10),
      environment: {
        WOOLIE_ENV: Stack.of(this).stackName,
        DB_ENGINE: 'dsql',
        DB_HOST: this.endpoint,
        DB_USER: 'admin',
        APP_IAM_ROLE_ARN: appRole.roleArn,
      },
    });

    // Runs on every deploy whose runner code changed, before the stack reports success.
    return new triggers.Trigger(this, 'MigrateOnDeploy', {
      handler: runner.function,
      executeOnHandlerChange: true,
      timeout: Duration.minutes(10),
      invocationType: triggers.InvocationType.REQUEST_RESPONSE,
    });
  }
}

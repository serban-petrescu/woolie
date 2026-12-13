import { RemovalPolicy, Stack, type StackProps, aws_cognito as cognito, aws_ssm as ssm } from 'aws-cdk-lib';
import type { Construct } from 'constructs';

export interface SharedStackProps extends StackProps {
  stage: string;
  domainPrefix: string;
}

// One long-lived pool per account and stage. Per-environment app stacks only attach clients to it.
export class SharedStack extends Stack {
  readonly userPool: cognito.UserPool;
  readonly domainUrl: string;

  constructor(scope: Construct, id: string, props: SharedStackProps) {
    super(scope, id, props);

    this.userPool = new cognito.UserPool(this, 'UserPool', {
      userPoolName: `woolie-${props.stage}`,
      featurePlan: cognito.FeaturePlan.ESSENTIALS,
      selfSignUpEnabled: false,
      signInAliases: { email: true },
      signInCaseSensitive: false,
      autoVerify: { email: true },
      standardAttributes: { email: { required: true, mutable: true } },
      // Cognito requires password to stay enabled as a first factor; passkeys are the intended path.
      signInPolicy: { allowedFirstAuthFactors: { password: true, passkey: true } },
      passkeyUserVerification: cognito.PasskeyUserVerification.REQUIRED,
      accountRecovery: cognito.AccountRecovery.EMAIL_ONLY,
      deletionProtection: true,
      removalPolicy: RemovalPolicy.RETAIN,
    });

    const domain = this.userPool.addDomain('Domain', {
      cognitoDomain: { domainPrefix: props.domainPrefix },
      managedLoginVersion: cognito.ManagedLoginVersion.NEWER_MANAGED_LOGIN,
    });
    this.domainUrl = domain.baseUrl();

    new ssm.StringParameter(this, 'UserPoolIdParam', {
      parameterName: `/woolie/${props.stage}/cognito/user-pool-id`,
      stringValue: this.userPool.userPoolId,
    });
    new ssm.StringParameter(this, 'DomainParam', {
      parameterName: `/woolie/${props.stage}/cognito/domain-url`,
      stringValue: this.domainUrl,
    });
  }
}

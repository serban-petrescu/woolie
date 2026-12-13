import { RemovalPolicy, aws_cognito as cognito, aws_ssm as ssm } from 'aws-cdk-lib';
import { Construct } from 'constructs';

import { ssmParameterName } from '../constants/naming.constant.ts';

export interface IdentityProps {
  stage: string;
  domainPrefix: string;
}

// Passkeys only for now. Cognito insists password stays an allowed first factor alongside them.
export class Identity extends Construct {
  readonly userPool: cognito.UserPool;
  readonly domainUrl: string;

  constructor(scope: Construct, id: string, props: IdentityProps) {
    super(scope, id);

    this.userPool = new cognito.UserPool(this, 'UserPool', {
      userPoolName: `woolie-${props.stage}`,
      featurePlan: cognito.FeaturePlan.ESSENTIALS,
      selfSignUpEnabled: false,
      signInAliases: { email: true },
      signInCaseSensitive: false,
      autoVerify: { email: true },
      standardAttributes: { email: { required: true, mutable: true } },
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

    new ssm.StringParameter(this, 'UserPoolIdParameter', {
      parameterName: ssmParameterName(props.stage, 'cognito', 'user-pool-id'),
      stringValue: this.userPool.userPoolId,
    });
    new ssm.StringParameter(this, 'DomainUrlParameter', {
      parameterName: ssmParameterName(props.stage, 'cognito', 'domain-url'),
      stringValue: this.domainUrl,
    });
  }
}

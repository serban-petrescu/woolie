import { secretParameterPrefix } from '@woolie/shared/constants/secret.constant';
import { Stack, aws_iam as iam } from 'aws-cdk-lib';
import { Construct } from 'constructs';

export interface SecretsAccessProps {
  envName: string;
  readers: iam.IRole[];
}

// Secret values are written out of band by the setup-secrets script; CDK only grants read access to them.
export class SecretsAccess extends Construct {
  constructor(scope: Construct, id: string, props: SecretsAccessProps) {
    super(scope, id);
    const { region, account } = Stack.of(this);
    const parameterArns = `arn:aws:ssm:${region}:${account}:parameter${secretParameterPrefix(props.envName)}*`;

    for (const reader of props.readers) {
      iam.Grant.addToPrincipal({
        grantee: reader,
        actions: ['ssm:GetParameter', 'ssm:GetParameters'],
        resourceArns: [parameterArns],
      });
      // SecureStrings use the AWS-managed aws/ssm key, which can only be scoped through the calling service.
      iam.Grant.addToPrincipal({
        grantee: reader,
        actions: ['kms:Decrypt'],
        resourceArns: [`arn:aws:kms:${region}:${account}:key/*`],
        conditions: { StringEquals: { 'kms:ViaService': `ssm.${region}.amazonaws.com` } },
      });
    }
  }
}

import { Stack, type StackProps } from 'aws-cdk-lib';
import type { Construct } from 'constructs';

import { Identity } from '../constructs/identity.construct.ts';
import type { StageConfig } from '../models/environment-config.model.ts';

export interface SharedStackProps extends StackProps {
  config: StageConfig;
}

// Long-lived resources shared by every environment in a stage; ephemeral app stacks only attach to them.
export class SharedStack extends Stack {
  readonly identity: Identity;

  constructor(scope: Construct, id: string, props: SharedStackProps) {
    super(scope, id, props);
    this.identity = new Identity(this, 'Identity', {
      stage: props.config.stage,
      domainPrefix: `woolie-${props.config.stage}-${props.config.account}`,
    });
  }
}

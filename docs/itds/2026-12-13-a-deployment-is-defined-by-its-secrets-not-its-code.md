# A deployment is defined by its secrets, not its code

## Decision

Nothing that ties Woolie to one owner lives in the repository. The AWS account, region, GitHub App, worker repository, installation, and model gateway are supplied per deployment:

- **AWS target:** CDK context (`-c account=… -c region=…`) or the active AWS credentials. In CI, the `dev` GitHub environment holds `AWS_ACCOUNT_ID`, `AWS_REGION`, and `AWS_DEPLOY_ROLE_ARN` as secrets.
- **Runtime connections:** JSON SecureStrings under `/woolie/<env>/` in SSM, named in `packages/shared/src/constants/secret.constant.ts` and validated by Zod schemas in `apps/api/src/app/common/models/secret-config.model.ts`. The `setup-secrets` script writes them; CDK only grants read access to the prefix.

The API reads secrets at runtime through `SecretConfigService` and never logs their values.

## Why

Woolie should be runnable by other people with their own AWS account and GitHub identity. A hard-coded account ID or repository name forces a fork to edit code and keeps drifting back in with every change.

## Alternatives

- **Config file committed per deployment:** simple, but the public repository would publish every operator's account IDs and repository wiring.
- **CDK-created secrets:** CloudFormation cannot create SecureStrings, and secret values in templates would land in the synthesized assembly.

## Consequences

- A new deployment needs one run of `setup-secrets` before the API can reach GitHub or the model gateway.
- Secrets are cached in each Lambda for five minutes, so a rotation takes effect within that window.

# Deploying your own Woolie

Woolie runs in your AWS account and acts on GitHub through your own GitHub App. Nothing about your deployment is stored in this repository.

## 1. AWS

You need an AWS account with CDK bootstrapped in your region (`pnpm --filter @woolie/infra cdk bootstrap`). For deployments from GitHub Actions, create an IAM role that trusts GitHub's OIDC provider for your repository's `dev` environment and can assume the `cdk-*` bootstrap roles.

## 2. GitHub App

Create a private GitHub App with these repository permissions, install it on your fork only, and download its private key:

- Contents, Pull requests, Issues: read and write
- Actions: read and write (to dispatch the worker workflow)
- Checks, Metadata: read

## 3. Secrets

Write the deployment's secrets to SSM. Values are read from files so they never appear in shell history:

```sh
pnpm --filter @woolie/infra setup-secrets --env dev --region <region> \
  --github-app-id <app id> --github-app-key-file <app.pem> \
  --github-owner <login> --github-repo <repo> --github-repo-id <repo id> \
  --github-installation-id <installation id> \
  --model-gateway-key-file <key file> --model-gateway-base-url <OpenAI-compatible url> --smart-model <model id> \
  --rotate-task-token-key
```

Repository and installation IDs come from `gh api repos/<owner>/<repo> --jq .id` and the App's installation settings.

## 4. GitHub environment

Create a `dev` environment that only accepts deployments from `main`, with these secrets: `AWS_ACCOUNT_ID`, `AWS_REGION`, `AWS_DEPLOY_ROLE_ARN`.

## 5. Deploy

```sh
pnpm --filter @woolie/infra cdk deploy --all -c stage=dev -c account=<account> -c region=<region>
```

After that, every merge to `main` deploys through the `deploy-dev` workflow.

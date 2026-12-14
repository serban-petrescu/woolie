import type { aws_iam as iam } from 'aws-cdk-lib';
import { Duration, RemovalPolicy, aws_lambda as lambda, aws_logs as logs } from 'aws-cdk-lib';
import { NodejsFunction, OutputFormat } from 'aws-cdk-lib/aws-lambda-nodejs';
import { Construct } from 'constructs';
import { join } from 'node:path';

import { API_ENTRYPOINTS_DIR, LOCKFILE_PATH, REPO_ROOT } from '../constants/paths.constant.ts';
import { normalizeSourceMapCommand } from '../utils/source-map-command.util.ts';

export interface WoolieFunctionProps {
  // File name under apps/api/src/entrypoints, e.g. `api-handler.lambda.ts`.
  entrypoint: string;
  role: iam.IRole;
  environment: Record<string, string>;
  memorySize?: number;
  timeout?: Duration;
  logRetention?: logs.RetentionDays;
}

// The one way Woolie builds a Node Lambda: same runtime, architecture, bundling, and logging everywhere.
export class WoolieFunction extends Construct {
  readonly function: NodejsFunction;

  constructor(scope: Construct, id: string, props: WoolieFunctionProps) {
    super(scope, id);

    const logGroup = new logs.LogGroup(this, 'Logs', {
      retention: props.logRetention ?? logs.RetentionDays.ONE_MONTH,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    this.function = new NodejsFunction(this, 'Function', {
      entry: join(API_ENTRYPOINTS_DIR, props.entrypoint),
      projectRoot: REPO_ROOT,
      depsLockFilePath: LOCKFILE_PATH,
      runtime: lambda.Runtime.NODEJS_26_X,
      architecture: lambda.Architecture.ARM_64,
      memorySize: props.memorySize ?? 512,
      timeout: props.timeout ?? Duration.seconds(30),
      role: props.role,
      logGroup,
      environment: { ...props.environment, POWERTOOLS_LOG_LEVEL: 'INFO', NODE_OPTIONS: '--enable-source-maps' },
      bundling: {
        format: OutputFormat.ESM,
        target: 'node26',
        minify: true,
        sourceMap: true,
        // ESM output still needs require() for CommonJS dependencies that call it at runtime.
        banner: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
        // esbuild writes map paths relative to the output directory and has no option to change that
        // (sourceRoot and sourcesContent leave them as they are), so a script rewrites them repository-relative.
        commandHooks: {
          beforeBundling: () => [],
          beforeInstall: () => [],
          afterBundling: (inputDir, outputDir) => [normalizeSourceMapCommand(inputDir, outputDir)],
        },
      },
    });
  }
}

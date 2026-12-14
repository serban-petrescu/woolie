import { App, Stack, aws_iam as iam } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { WoolieFunction } from './woolie-function.construct.ts';

const scratch = mkdtempSync(join(tmpdir(), 'woolie-function-'));

interface Synthesized {
  s3Key: string;
  assetDir: string;
  environment: Record<string, string>;
}

function synthesize(outdir: string): Synthesized {
  const app = new App({ outdir });
  const stack = new Stack(app, 'Test', { env: { account: '123456789012', region: 'eu-central-1' } });
  const role = new iam.Role(stack, 'Role', { assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com') });
  new WoolieFunction(stack, 'Migrations', { entrypoint: 'migration-runner.lambda.ts', role, environment: {} });
  app.synth();
  const [resource] = Object.values(Template.fromStack(stack).findResources('AWS::Lambda::Function'));
  const properties = resource?.Properties as {
    Code: { S3Key: string };
    Environment: { Variables: Record<string, string> };
  };
  const s3Key = properties.Code.S3Key;
  return {
    s3Key,
    assetDir: join(outdir, `asset.${s3Key.replace(/\.zip$/, '')}`),
    environment: properties.Environment.Variables,
  };
}

describe('WoolieFunction', () => {
  let shallow: Synthesized;
  let deep: Synthesized;

  beforeAll(() => {
    // Different depths change every relative path esbuild would write into the source map.
    shallow = synthesize(join(scratch, 'a'));
    deep = synthesize(join(scratch, 'b', 'nested', 'deeper'));
  }, 120_000);

  afterAll(() => {
    rmSync(scratch, { recursive: true, force: true });
  });

  it('hashes the same code to the same asset regardless of the output directory', () => {
    expect(deep.s3Key).toBe(shallow.s3Key);
  });

  it('maps the bundle to repository source files', () => {
    const sourceMap = JSON.parse(readFileSync(join(shallow.assetDir, 'index.mjs.map'), 'utf8')) as {
      sources: string[];
    };
    expect(sourceMap.sources).toContain('apps/api/src/entrypoints/migration-runner.lambda.ts');
    expect(sourceMap.sources.every((source) => !source.startsWith('..') && !source.startsWith('/'))).toBe(true);
  });

  it('applies source maps to stack traces at runtime', () => {
    expect(shallow.environment.NODE_OPTIONS).toBe('--enable-source-maps');
  });
});

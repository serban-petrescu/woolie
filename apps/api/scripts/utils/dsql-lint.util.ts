import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

// dsql-lint exit codes: 0 clean, 1 unfixable errors, 2 usage error, 3 fixed with advisories.
const DSQL_LINT_CLEAN = 0;
const DSQL_LINT_FIXED_WITH_WARNINGS = 3;

const PLATFORM_PACKAGES: Record<string, string> = {
  'darwin-arm64': '@aws/dsql-lint-darwin-arm64',
  'darwin-x64': '@aws/dsql-lint-darwin-x64',
  'linux-arm64': '@aws/dsql-lint-linux-arm64',
  'linux-x64': '@aws/dsql-lint-linux-x64',
  'win32-x64': '@aws/dsql-lint-win32-x64',
};

// Resolves the native binary directly so no shell is involved on any platform.
function dsqlLintBinary(): string {
  const platformPackage = PLATFORM_PACKAGES[`${process.platform}-${process.arch}`];
  if (!platformPackage) {
    throw new Error(`dsql-lint has no binary for ${process.platform}-${process.arch}`);
  }
  const lintRequire = createRequire(createRequire(import.meta.url).resolve('@aws/dsql-lint/package.json'));
  const packageDir = dirname(lintRequire.resolve(`${platformPackage}/package.json`));
  return join(packageDir, 'bin', process.platform === 'win32' ? 'dsql-lint.exe' : 'dsql-lint');
}

function withTempDir<T>(work: (dir: string) => T): T {
  const dir = mkdtempSync(join(tmpdir(), 'woolie-dsql-lint-'));
  try {
    return work(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// Fixed one statement at a time because the linter's output drops statement boundaries.
export function fixStatementForDsql(statement: string): string {
  return withTempDir((dir) => {
    const input = join(dir, 'in.sql');
    const output = join(dir, 'out.sql');
    writeFileSync(input, `${statement};\n`);
    const result = spawnSync(dsqlLintBinary(), ['--fix', input, '-o', output], { encoding: 'utf8' });
    if (result.status !== DSQL_LINT_CLEAN && result.status !== DSQL_LINT_FIXED_WITH_WARNINGS) {
      throw new Error(`dsql-lint cannot make this statement DSQL-compatible:\n${statement}\n${result.stdout}`);
    }
    if (result.status === DSQL_LINT_FIXED_WITH_WARNINGS) {
      console.warn(result.stdout.trim());
    }
    return readFileSync(output, 'utf8').trim().replace(/;$/, '');
  });
}

export function lintStatementsForDsql(statements: readonly string[]): { ok: boolean; output: string } {
  return withTempDir((dir) => {
    const input = join(dir, 'migration.sql');
    writeFileSync(input, statements.map((statement) => `${statement};`).join('\n'));
    const result = spawnSync(dsqlLintBinary(), [input], { encoding: 'utf8' });
    return { ok: result.status === DSQL_LINT_CLEAN, output: `${result.stdout}${result.stderr}` };
  });
}

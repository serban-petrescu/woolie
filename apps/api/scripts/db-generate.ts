// The adapter's own `generate` shells out to `npx` via execFileSync, which does not resolve on Windows.
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const MIGRATIONS_DIR = 'drizzle';
// dsql-lint exits 3 when it applied fixes that carry advisories (NOT VALID foreign keys, ASYNC indexes).
const ACCEPTED_TRANSFORM_EXIT_CODES = new Set([0, 3]);

function run(args: string[]): number {
  try {
    execFileSync('pnpm', ['exec', ...args], { stdio: 'inherit', shell: process.platform === 'win32' });
    return 0;
  } catch (error) {
    return (error as { status?: number }).status ?? 1;
  }
}

if (run(['drizzle-kit', 'generate', '--config', 'drizzle.config.ts']) !== 0) {
  process.exit(1);
}

for (const file of readdirSync(MIGRATIONS_DIR).filter((name) => name.endsWith('.sql'))) {
  const path = join(MIGRATIONS_DIR, file);
  const code = run(['aurora-dsql-drizzle', 'transform', path, '-o', path]);
  if (!ACCEPTED_TRANSFORM_EXIT_CODES.has(code)) {
    console.error(`dsql transform failed for ${path} (exit ${String(code)})`);
    process.exit(1);
  }
}

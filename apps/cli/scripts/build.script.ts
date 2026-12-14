import { build } from 'esbuild';
import { chmodSync } from 'node:fs';
import { join } from 'node:path';

const OUTFILE = join(import.meta.dirname, '..', 'dist', 'woolie.mjs');

// One self-contained file, so `pnpm link --global` puts a working `woolie` on the PATH.
await build({
  entryPoints: [join(import.meta.dirname, '..', 'src', 'cli.ts')],
  outfile: OUTFILE,
  bundle: true,
  platform: 'node',
  target: 'node26',
  format: 'esm',
  minify: false,
  sourcemap: 'inline',
  banner: {
    js: "#!/usr/bin/env node\nimport { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
  },
});
chmodSync(OUTFILE, 0o755);
console.log(`built ${OUTFILE}`);

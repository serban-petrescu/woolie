import { build } from 'esbuild';
import { chmodSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const BANNER = "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);";

// `wai` is self-contained so the agent's shell can run it from anywhere. The launcher keeps Pi external:
// Pi resolves its own bundled resources from node_modules at runtime.
await build({
  entryPoints: [join(ROOT, 'src', 'wai.ts')],
  outfile: join(ROOT, 'dist', 'wai.mjs'),
  bundle: true,
  platform: 'node',
  target: 'node26',
  format: 'esm',
  banner: { js: `#!/usr/bin/env node\n${BANNER}` },
});
chmodSync(join(ROOT, 'dist', 'wai.mjs'), 0o755);
console.log('built dist/wai.mjs');

import { join } from 'node:path';

// A trailing backslash would escape the closing quote when Windows splits the arguments.
const UNPORTABLE = /["%$`!^&|<>]|\\$/;

// CDK runs bundling hooks through `bash -c` on Linux and macOS and `cmd.exe /c` on Windows. The command parses the
// same in both only if it does not start with a quote (cmd.exe would strip the first and last quote of the line),
// quotes each path verbatim (JSON escaping doubles Windows backslashes), and contains nothing either shell expands.
export function normalizeSourceMapCommand(repoRoot: string, outputDir: string): string {
  const args = [
    join(repoRoot, 'apps', 'infra', 'scripts', 'normalize-source-map.script.ts'),
    join(outputDir, 'index.mjs.map'),
    repoRoot,
  ];
  const unportable = args.find((arg) => UNPORTABLE.test(arg));
  if (unportable !== undefined) {
    throw new Error(
      `Cannot pass ${unportable} to a bundling hook on every shell; use a path without ${UNPORTABLE.source}.`,
    );
  }
  return ['node', ...args.map((arg) => `"${arg}"`)].join(' ');
}

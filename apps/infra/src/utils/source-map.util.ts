import { posix, win32 } from 'node:path';
import { fileURLToPath } from 'node:url';

export type PathFlavor = 'posix' | 'win32';

// Returns a source map entry as a forward-slash path relative to the repository root.
// esbuild writes sources relative to the map, except across Windows drives where no relative path exists:
// there it writes `file:///D:/...` URLs, which must not be resolved as relative paths.
export function toRepositoryRelativeSource(
  source: string,
  mapDir: string,
  repoRoot: string,
  flavor: PathFlavor = process.platform === 'win32' ? 'win32' : 'posix',
): string {
  const path = flavor === 'win32' ? win32 : posix;
  const absolute = source.startsWith('file:')
    ? fileURLToPath(source, { windows: flavor === 'win32' })
    : path.resolve(mapDir, source);
  return path.relative(repoRoot, absolute).split(path.sep).join('/');
}

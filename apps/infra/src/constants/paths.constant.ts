import { join } from 'node:path';

export const REPO_ROOT = join(import.meta.dirname, '..', '..', '..', '..');
export const API_ENTRYPOINTS_DIR = join(REPO_ROOT, 'apps', 'api', 'src', 'entrypoints');
export const LOCKFILE_PATH = join(REPO_ROOT, 'pnpm-lock.yaml');

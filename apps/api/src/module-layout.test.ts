import { is } from 'drizzle-orm';
import { PgTable } from 'drizzle-orm/pg-core';
import { readdirSync } from 'node:fs';
import { sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

import * as allEntities from './app/common/entities/all-entities.ts';

const SRC_DIR = fileURLToPath(new URL('.', import.meta.url));

// The stereotypes of the AGENTS.md code layout: the suffix a file carries and the folder it must sit in.
const STEREOTYPE_FOLDERS: Readonly<Record<string, string>> = {
  entity: 'entities',
  model: 'models',
  repository: 'repositories',
  service: 'services',
  'orpc-router': 'routers',
  constant: 'constants',
  util: 'utils',
  middleware: 'middleware',
  lambda: 'entrypoints',
  container: 'containers',
};

// Third-party and AWS clients are services too, but they live by provider under `common/integrations/<provider>/`.
function isIntegrationService(segments: readonly string[]): boolean {
  return segments.length === 5 && segments[1] === 'common' && segments[2] === 'integrations';
}

const sourceFiles = readdirSync(SRC_DIR, { recursive: true, encoding: 'utf8' })
  .filter((path) => path.endsWith('.ts'))
  .map((path) => path.split(sep));

function stereotypeOf(fileName: string): string | undefined {
  const base = fileName.replace(/(\.integration)?(\.test)?\.ts$/, '');
  return Object.keys(STEREOTYPE_FOLDERS).find((suffix) => base.endsWith(`.${suffix}`));
}

describe('module layout', () => {
  it('finds stereotype files to check', () => {
    expect(sourceFiles.some((segments) => stereotypeOf(segments.at(-1) ?? '') !== undefined)).toBe(true);
  });

  it('keeps every stereotype file in its suffixed folder', () => {
    const misplaced = sourceFiles
      .filter((segments) => {
        const stereotype = stereotypeOf(segments.at(-1) ?? '');
        if (stereotype === undefined) {
          return false;
        }
        if (stereotype === 'service' && isIntegrationService(segments)) {
          return false;
        }
        return segments.at(-2) !== STEREOTYPE_FOLDERS[stereotype];
      })
      .map((segments) => segments.join('/'));
    expect(misplaced).toEqual([]);
  });

  it('re-exports every table from all-entities.ts', async () => {
    const registered = new Set<unknown>(Object.values(allEntities).filter((value) => is(value, PgTable)));
    const entityFiles = sourceFiles.filter((segments) => (segments.at(-1) ?? '').endsWith('.entity.ts'));
    const missing: string[] = [];
    for (const segments of entityFiles) {
      const module = (await import(pathToFileURL(SRC_DIR + segments.join(sep)).href)) as Record<string, unknown>;
      for (const [name, value] of Object.entries(module)) {
        if (is(value, PgTable) && !registered.has(value)) {
          missing.push(`${segments.join('/')}: ${name}`);
        }
      }
    }
    expect(entityFiles.length).toBeGreaterThan(0);
    expect(missing).toEqual([]);
  });
});

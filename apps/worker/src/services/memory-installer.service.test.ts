import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

import { buildMemoryIndex, installMemories } from './memory-installer.service.ts';

const scratch = mkdtempSync(join(tmpdir(), 'woolie-memories-'));
const memoriesDir = join(scratch, 'memories');
const memory = { name: 'verdict-first', description: 'Serban wants the verdict first', body: 'Lead with the answer.' };

afterAll(() => {
  rmSync(scratch, { recursive: true, force: true });
});

describe('memories', () => {
  it('writes one file per memory and replaces whatever was there', () => {
    installMemories(memoriesDir, [{ ...memory, name: 'stale' }]);
    installMemories(memoriesDir, [memory]);

    expect(readdirSync(memoriesDir)).toEqual(['verdict-first.md']);
    expect(readFileSync(join(memoriesDir, 'verdict-first.md'), 'utf8')).toBe(
      '# Serban wants the verdict first\n\nLead with the answer.\n',
    );
  });

  it('indexes each memory by title and path', () => {
    const index = buildMemoryIndex(memoriesDir, [memory]);

    expect(index).toContain(`- Serban wants the verdict first (${join(memoriesDir, 'verdict-first.md')})`);
  });

  it('adds nothing to the prompt when there are no memories', () => {
    expect(buildMemoryIndex(memoriesDir, [])).toBeUndefined();
  });
});

import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { SEED_SKILL_DOCUMENTS } from '../constants/seed-skill.constant.ts';
import { parseSeedSkills } from './seed-skill.util.ts';

const SEED_DIR = join(import.meta.dirname, '..', 'seeds', 'skills');

describe('seed skills', () => {
  it('ships every seed file in the folder, so none is silently left out of the bundle', () => {
    expect(Object.keys(SEED_SKILL_DOCUMENTS).sort()).toEqual(readdirSync(SEED_DIR).sort());
  });

  it('parses every seed into a skill Pi will load', () => {
    expect(parseSeedSkills(SEED_SKILL_DOCUMENTS).map((seed) => seed.name)).toEqual(
      Object.keys(SEED_SKILL_DOCUMENTS).map((file) => file.replace(/\.md$/, '')),
    );
  });

  it('refuses a seed whose file name differs from its skill name', () => {
    const document = '---\nname: other\ndescription: Something.\n---\n\nBody';
    expect(() => parseSeedSkills({ 'woolie-engineering.md': document })).toThrow('named after the skill');
  });
});

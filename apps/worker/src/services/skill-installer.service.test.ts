import { parseSkillDocument } from '@woolie/shared/utils/skill-document.util';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { installSkills } from './skill-installer.service.ts';

const scratch = mkdtempSync(join(tmpdir(), 'woolie-skills-'));
const skillsDir = join(scratch, 'skills');

afterEach(() => {
  rmSync(scratch, { recursive: true, force: true });
});

describe('installSkills', () => {
  it('writes one SKILL.md per skill that Pi can parse back', () => {
    const skill = { name: 'woolie-engineering', description: 'How Woolie changes code.', body: '# Changing code' };

    installSkills(skillsDir, [skill]);

    expect(readdirSync(skillsDir)).toEqual(['woolie-engineering']);
    expect(parseSkillDocument(readFileSync(join(skillsDir, 'woolie-engineering', 'SKILL.md'), 'utf8'))).toEqual(skill);
  });

  it('removes skills that are no longer active', () => {
    mkdirSync(join(skillsDir, 'stale'), { recursive: true });
    writeFileSync(join(skillsDir, 'stale', 'SKILL.md'), 'old');

    installSkills(skillsDir, []);

    expect(existsSync(join(skillsDir, 'stale'))).toBe(false);
    expect(readdirSync(skillsDir)).toEqual([]);
  });
});

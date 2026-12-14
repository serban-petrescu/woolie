import type { CurrentTaskResponse } from '@woolie/shared/api/agent/models/agent.model';
import { renderSkillDocument } from '@woolie/shared/utils/skill-document.util';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Skills come only from the platform: the directory is rebuilt each turn, so nothing from the checkout or an
// earlier turn can masquerade as one.
export function installSkills(skillsDir: string, skills: CurrentTaskResponse['skills']): void {
  rmSync(skillsDir, { recursive: true, force: true });
  for (const skill of skills) {
    const dir = join(skillsDir, skill.name);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'SKILL.md'), renderSkillDocument(skill));
  }
  mkdirSync(skillsDir, { recursive: true });
}

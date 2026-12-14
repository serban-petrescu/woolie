import { parseSkillDocument } from '@woolie/shared/utils/skill-document.util';

import type { SkillSeed } from '../models/lesson.model.ts';

export function parseSeedSkills(documents: Readonly<Record<string, string>>): SkillSeed[] {
  return Object.entries(documents).map(([file, document]) => {
    const skill = parseSkillDocument(document);
    if (file !== `${skill.name}.md`) {
      throw new Error(`seed ${file} declares the name ${skill.name}; the file must be named after the skill`);
    }
    return { name: skill.name, description: skill.description, bodyText: skill.body };
  });
}

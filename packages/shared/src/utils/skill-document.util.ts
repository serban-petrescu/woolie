import { parse, stringify } from 'yaml';

import { type SkillResponse, skillResponseSchema } from '../api/lessons/models/lesson.model.ts';

const FRONTMATTER = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/;
const frontmatterSchema = skillResponseSchema.pick({ name: true, description: true }).strict();

// A SKILL.md as Pi reads it: YAML frontmatter with the routing fields, then the instructions.
export function parseSkillDocument(document: string): SkillResponse {
  const match = FRONTMATTER.exec(document.replaceAll('\r\n', '\n'));
  if (!match) {
    throw new Error('a skill document starts with a --- frontmatter block');
  }
  const frontmatter = frontmatterSchema.parse(parse(match[1] ?? ''));
  return skillResponseSchema.parse({ ...frontmatter, body: (match[2] ?? '').trim() });
}

// YAML quoting is left to the library, so no description can break out of the frontmatter.
export function renderSkillDocument(skill: SkillResponse): string {
  const frontmatter = stringify({ name: skill.name, description: skill.description }, { lineWidth: 0 });
  return `---\n${frontmatter}---\n\n${skill.body}\n`;
}

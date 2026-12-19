import { renderSkillDocument } from '@woolie/shared/utils/skill-document.util';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { findStaleSkills } from './stale-skill.util.ts';

const workdir = join('/', 'work', 'repo');
const skillsDir = join('/', 'work', '.woolie-agent', 'skills');
const skillPath = join(skillsDir, 'woolie-reflection', 'SKILL.md');
const before = { name: 'woolie-reflection', description: 'How to reflect.', body: '# Reflect\n\nPropose episodes.' };
const after = { ...before, body: '# Reflect\n\nPropose principles.' };

// A turn on which the agent read a file with Pi's read tool and got this text back.
function readTurn(id: string, path: string, text: string): unknown[] {
  return [
    { role: 'assistant', content: [{ type: 'toolCall', id, name: 'read', arguments: { path } }] },
    { role: 'toolResult', toolCallId: id, toolName: 'read', content: [{ type: 'text', text }] },
  ];
}

describe('findStaleSkills', () => {
  it('flags a skill whose installed text changed since the session read it', () => {
    const messages = readTurn('call_1', skillPath, renderSkillDocument(before));

    expect(findStaleSkills(messages, { workdir, skillsDir, skills: [after] })).toEqual([
      { name: 'woolie-reflection', path: skillPath },
    ]);
  });

  it('leaves a skill alone when the session read the current text, in full or in part', () => {
    const partial = `${renderSkillDocument(after).split('\n').slice(0, 3).join('\n')}\n\n[5 more lines in file. Use offset=4 to continue.]`;
    const messages = [
      ...readTurn('call_1', skillPath, renderSkillDocument(after)),
      ...readTurn('call_2', skillPath, partial),
    ];

    expect(findStaleSkills(messages, { workdir, skillsDir, skills: [after] })).toEqual([]);
  });

  it('judges by the last read, so a skill re-read after it changed is current again', () => {
    const messages = [
      ...readTurn('call_1', skillPath, renderSkillDocument(before)),
      ...readTurn('call_2', skillPath, renderSkillDocument(after)),
    ];

    expect(findStaleSkills(messages, { workdir, skillsDir, skills: [after] })).toEqual([]);
  });

  it('flags a skill that is no longer installed', () => {
    const messages = readTurn('call_1', skillPath, renderSkillDocument(before));

    expect(findStaleSkills(messages, { workdir, skillsDir, skills: [] })).toEqual([
      { name: 'woolie-reflection', path: undefined },
    ]);
  });

  it('ignores reads of files that are not installed skills', () => {
    const messages = readTurn('call_1', 'AGENTS.md', 'anything');

    expect(findStaleSkills(messages, { workdir, skillsDir, skills: [after] })).toEqual([]);
  });
});

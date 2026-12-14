import { describe, expect, it } from 'vitest';

import { parseSkillDocument, renderSkillDocument } from './skill-document.util.ts';

const DOCUMENT = [
  '---',
  'name: woolie-engineering',
  'description: How Woolie changes code.',
  '---',
  '',
  '# Changing code',
  '',
  '1. Branch.',
  '',
].join('\n');

describe('skill documents', () => {
  it('parses the routing fields and the instructions', () => {
    expect(parseSkillDocument(DOCUMENT)).toEqual({
      name: 'woolie-engineering',
      description: 'How Woolie changes code.',
      body: '# Changing code\n\n1. Branch.',
    });
  });

  it('accepts Windows line endings', () => {
    expect(parseSkillDocument(DOCUMENT.replaceAll('\n', '\r\n')).name).toBe('woolie-engineering');
  });

  it.each([
    ['no frontmatter', '# Changing code'],
    ['a name Pi would refuse', DOCUMENT.replace('woolie-engineering', 'Woolie_Engineering')],
    ['a missing description', DOCUMENT.replace('description: How Woolie changes code.\n', '')],
    ['an unknown field', DOCUMENT.replace('---\n\n', 'disable-model-invocation: true\n---\n\n')],
    ['an empty body', DOCUMENT.slice(0, DOCUMENT.indexOf('# Changing'))],
  ])('rejects %s', (_label, document) => {
    expect(() => parseSkillDocument(document)).toThrow();
  });

  it('round-trips descriptions that would break naive YAML', () => {
    const skill = { name: 'tricky', description: 'Use when: "quotes", #hashes\nor ---', body: 'Body' };
    expect(parseSkillDocument(renderSkillDocument(skill))).toEqual(skill);
  });
});

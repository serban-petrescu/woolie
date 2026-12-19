import { describe, expect, it } from 'vitest';

import { buildTurnPrompt } from './turn-prompt.util.ts';

describe('buildTurnPrompt', () => {
  it('presents each message with its author id and asks for a wai reply', () => {
    const prompt = buildTurnPrompt([
      {
        id: 'msg_1',
        authorKind: 'human',
        authorUserId: 'usr_1',
        bodyText: 'Find apartments in Cluj',
        createdAt: '2026-12-14T10:00:00.000Z',
      },
    ]);

    expect(prompt).toContain('<message author="human usr_1" at="2026-12-14T10:00:00.000Z">\nFind apartments in Cluj');
    expect(prompt).toContain('wai reply');
  });

  it('tells the agent to re-read changed skills before the messages', () => {
    const prompt = buildTurnPrompt(
      [],
      [
        { name: 'woolie-reflection', path: '/skills/woolie-reflection/SKILL.md' },
        { name: 'old-skill', path: undefined },
      ],
    );

    expect(prompt).toMatch(/^Skills you read on an earlier turn have changed/);
    expect(prompt).toContain('- woolie-reflection changed: read /skills/woolie-reflection/SKILL.md again');
    expect(prompt).toContain('- old-skill is no longer available');
  });

  it('says nothing about skills when none changed', () => {
    expect(buildTurnPrompt([])).not.toContain('Skills you read');
  });
});

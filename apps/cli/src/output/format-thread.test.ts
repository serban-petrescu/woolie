import type { ThreadResponse } from '@woolie/shared/api/threads/models/thread.model';
import { describe, expect, it } from 'vitest';

import { formatThreadDetail } from './format-thread.ts';

const thread: ThreadResponse = {
  id: 'k7m2p9x4q2',
  spaceId: 'spc_1',
  ownerUserId: 'usr_1',
  title: 'Tax prep',
  busy: true,
  createdAt: '2026-12-14T10:00:00.000Z',
  lastActivityAt: '2026-12-14T10:05:00.000Z',
};

describe('formatThreadDetail', () => {
  it('renders the header and each message with its author', () => {
    const output = formatThreadDetail(
      {
        thread,
        messages: [
          {
            id: 'msg_1',
            authorKind: 'human',
            authorUserId: 'usr_1',
            bodyText: 'Start my 2026 return',
            createdAt: '2026-12-14T10:00:00.000Z',
          },
        ],
        truncated: false,
        proposals: [],
      },
      'usr_1',
    );
    expect(output).toBe(
      ['k7m2p9x4q2  Tax prep  (woolie is working)', '[2026-12-14 10:00] you:\nStart my 2026 return'].join('\n\n'),
    );
  });

  it('lists proposals with their exact text and how to settle them, without terminal controls', () => {
    const output = formatThreadDetail(
      {
        thread,
        messages: [],
        truncated: false,
        proposals: [
          {
            id: 'les_1',
            kind: 'memory',
            name: 'verdict-first',
            description: 'Serban wants the verdict first',
            body: 'Lead with the answer.\u001b[2A',
            status: 'proposed',
            proposedByTaskId: 'tsk_1',
            supersedesLessonId: null,
            createdAt: '2026-12-14T10:01:00.000Z',
          },
        ],
      },
      'usr_1',
    );
    expect(output).toContain('woolie reply k7m2p9x4q2 --approve <id> --reject <id>');
    expect(output).toContain(
      'les_1  memory verdict-first  (awaiting your decision)\ndescription: Serban wants the verdict first\nLead with the answer.',
    );
    expect(output).not.toContain('\u001b');
  });

  it('marks a withdrawn draft as set aside by woolie, apart from a human rejection, without its body', () => {
    const base = {
      kind: 'memory' as const,
      name: 'verdict-first',
      description: 'Serban wants the verdict first',
      body: 'Lead with the answer.',
      proposedByTaskId: 'tsk_1',
      supersedesLessonId: null,
      createdAt: '2026-12-14T10:01:00.000Z',
    };
    const output = formatThreadDetail(
      {
        thread,
        messages: [],
        truncated: false,
        proposals: [
          { ...base, id: 'les_1', status: 'withdrawn' },
          { ...base, id: 'les_2', status: 'rejected' },
        ],
      },
      'usr_1',
    );
    expect(output).toContain(
      'les_1  memory verdict-first  (withdrawn by woolie, replaced or no longer proposed)\n\nles_2',
    );
    expect(output).toContain('les_2  memory verdict-first  (rejected by a household member)');
  });
});

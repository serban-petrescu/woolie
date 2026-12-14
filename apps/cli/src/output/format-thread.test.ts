import { describe, expect, it } from 'vitest';

import { formatThreadDetail } from './format-thread.ts';

describe('formatThreadDetail', () => {
  it('renders the header and each message with its author', () => {
    const output = formatThreadDetail({
      thread: {
        id: 'k7m2p9x4q2',
        spaceId: 'spc_1',
        title: 'Tax prep',
        busy: true,
        createdAt: '2026-12-14T10:00:00.000Z',
        updatedAt: '2026-12-14T10:05:00.000Z',
      },
      messages: [
        {
          id: 'msg_1',
          role: 'user',
          authorUserId: 'usr_1',
          bodyText: 'Start my 2026 return',
          taskId: null,
          createdAt: '2026-12-14T10:00:00.000Z',
        },
      ],
    });
    expect(output).toBe(
      ['k7m2p9x4q2  Tax prep  (woolie is working)', '[2026-12-14 10:00] you:\nStart my 2026 return'].join('\n\n'),
    );
  });
});

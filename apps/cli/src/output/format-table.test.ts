import { describe, expect, it } from 'vitest';

import { formatTable } from './format-table.ts';

describe('formatTable', () => {
  it('pads columns to the widest cell', () => {
    expect(
      formatTable(
        ['SLUG', 'NAME'],
        [
          ['personal', 'Personal'],
          ['woolie', 'Woolie'],
        ],
      ),
    ).toBe(['SLUG      NAME', 'personal  Personal', 'woolie    Woolie'].join('\n'));
  });
});

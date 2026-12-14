import { describe, expect, it } from 'vitest';

import { formatTable } from './format-table.ts';

describe('formatTable', () => {
  it('pads columns to the widest cell', () => {
    expect(
      formatTable(
        ['SLUG', 'NAME'],
        [
          ['home', 'Home'],
          ['woolie', 'Woolie'],
        ],
      ),
    ).toBe(['SLUG    NAME', 'home    Home', 'woolie  Woolie'].join('\n'));
  });
});

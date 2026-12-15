import { describe, expect, it } from 'vitest';

import { toTerminalSafeText } from './terminal-text.util.ts';

describe('toTerminalSafeText', () => {
  it('keeps ordinary text, newlines, and tabs', () => {
    expect(toTerminalSafeText('line one\n\tline two, café ✓')).toBe('line one\n\tline two, café ✓');
  });

  it.each([
    ['a color code', 'safe\u001b[31mred\u001b[0m', 'safered'],
    ['a cursor move that could overwrite earlier lines', 'a\u001b[2Ab', 'ab'],
    ['a window title change ended by BEL', '\u001b]0;pwned\u0007text', 'text'],
    ['a window title change ended by ST', '\u001b]0;pwned\u001b\\text', 'text'],
    ['a carriage return that could hide what precedes it', 'approve this\rinnocent', 'approve thisinnocent'],
    ['a bare escape and other controls', 'x\u001by\u0008z\u009b', 'xyz'],
  ])('removes %s', (_label, input, expected) => {
    expect(toTerminalSafeText(input)).toBe(expected);
  });
});

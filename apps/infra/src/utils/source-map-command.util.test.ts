import { describe, expect, it } from 'vitest';

import { normalizeSourceMapCommand } from './source-map-command.util.ts';

describe('normalizeSourceMapCommand', () => {
  it('starts with the program so cmd.exe keeps every quote', () => {
    expect(normalizeSourceMapCommand('/repo', '/out')).toMatch(/^node "/);
  });

  it('keeps backslashes and spaces intact inside plain double quotes', () => {
    const command = normalizeSourceMapCommand('D:\\personal\\my woolie', 'C:\\Users\\me\\out');
    expect(command).toContain('"C:\\Users\\me\\out');
    expect(command).toContain(' "D:\\personal\\my woolie"');
    expect(command).not.toContain('\\\\');
  });

  it('refuses paths that a shell would expand', () => {
    expect(() => normalizeSourceMapCommand('/repo/100%', '/out')).toThrow(/bundling hook/);
    expect(() => normalizeSourceMapCommand('/repo/$HOME', '/out')).toThrow(/bundling hook/);
    expect(() => normalizeSourceMapCommand('D:\\', '/out')).toThrow(/bundling hook/);
  });
});

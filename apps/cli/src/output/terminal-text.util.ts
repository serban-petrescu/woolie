/* eslint-disable no-control-regex -- matching control characters is the purpose of this file */

// Agent-written text would otherwise be printed verbatim, so an escape sequence in it could rewrite the
// terminal: hide text, fake a prompt, or retitle the window. Newlines and tabs are kept; other controls go.
const CSI_SEQUENCE = /\u001b\[[0-?]*[ -/]*[@-~]/g;
const OSC_SEQUENCE = /\u001b\][^\u0007\u001b]*(?:\u0007|\u001b\\)/g;
const CONTROL_CHARACTER = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g;

export function toTerminalSafeText(text: string): string {
  return text.replace(CSI_SEQUENCE, '').replace(OSC_SEQUENCE, '').replace(CONTROL_CHARACTER, '');
}

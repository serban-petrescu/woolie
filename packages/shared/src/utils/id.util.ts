// Crockford Base32, lowercase. Excludes i/l/o/u so IDs survive being read aloud or retyped.
const ALPHABET = '0123456789abcdefghjkmnpqrstvwxyz';

const FLAT_ID_LENGTH = 12;
const ROOT_THREAD_ID_LENGTH = 10;
const CHILD_THREAD_SEGMENT_LENGTH = 6;

export const ID_PREFIXES = {
  user: 'usr',
  space: 'spc',
  message: 'msg',
  task: 'tsk',
  decision: 'dec',
  memory: 'mem',
} as const;

export type IdKind = keyof typeof ID_PREFIXES;

export function randomBase32(length: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  let out = '';
  for (const byte of bytes) {
    // 256 is an exact multiple of 32, so masking keeps the distribution uniform.
    out += ALPHABET.charAt(byte & 31);
  }
  return out;
}

export function newId(kind: IdKind): string {
  return `${ID_PREFIXES[kind]}_${randomBase32(FLAT_ID_LENGTH)}`;
}

export function newRootThreadId(): string {
  return randomBase32(ROOT_THREAD_ID_LENGTH);
}

export function newChildThreadId(parentThreadId: string): string {
  return `${parentThreadId}/${randomBase32(CHILD_THREAD_SEGMENT_LENGTH)}`;
}

const SEGMENT = `[${ALPHABET}]`;
const THREAD_ID_PATTERN = new RegExp(
  `^${SEGMENT}{${String(ROOT_THREAD_ID_LENGTH)}}(/${SEGMENT}{${String(CHILD_THREAD_SEGMENT_LENGTH)}})*$`,
);

export function isThreadId(value: string): boolean {
  return THREAD_ID_PATTERN.test(value);
}

export function isId(kind: IdKind, value: string): boolean {
  return new RegExp(`^${ID_PREFIXES[kind]}_${SEGMENT}{${String(FLAT_ID_LENGTH)}}$`).test(value);
}

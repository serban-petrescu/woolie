// CloudWatch counts each event as its UTF-8 bytes plus a fixed overhead, and rejects a whole batch over the cap.
const EVENT_OVERHEAD_BYTES = 26;
const BATCH_MAX_BYTES = 1_048_576;
// Well under CloudWatch's 1 MB per event, so a batch always holds several events.
export const EVENT_MAX_BYTES = 200_000;
const TRUNCATION_MARKER = '…[truncated]';

export interface LogLine {
  timestamp: number;
  message: string;
}

// One oversized tool result must cost only its own tail, never the batch it travels in.
export function truncateMessage(message: string, maxBytes = EVENT_MAX_BYTES): string {
  if (Buffer.byteLength(message) <= maxBytes) {
    return message;
  }
  const budget = maxBytes - Buffer.byteLength(TRUNCATION_MARKER);
  // Cutting bytes can split a multi-byte character; decoding drops the broken tail instead of corrupting it.
  const head = new TextDecoder().decode(Buffer.from(message).subarray(0, budget)).replace(/\uFFFD$/, '');
  return `${head}${TRUNCATION_MARKER}`;
}

export function splitIntoBatches(lines: readonly LogLine[], maxBytes = BATCH_MAX_BYTES): LogLine[][] {
  const batches: LogLine[][] = [];
  let current: LogLine[] = [];
  let size = 0;
  for (const line of lines) {
    const lineSize = Buffer.byteLength(line.message) + EVENT_OVERHEAD_BYTES;
    if (current.length > 0 && size + lineSize > maxBytes) {
      batches.push(current);
      current = [];
      size = 0;
    }
    current.push(line);
    size += lineSize;
  }
  if (current.length > 0) {
    batches.push(current);
  }
  return batches;
}

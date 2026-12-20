// Reflection is ordinary work in its own thread; the space keeps it out of the threads it reflects on.
export const REFLECTION_SPACE = 'woolie';

// Names the threads and nothing else: the reflection skill carries the method, so it can be improved by lessons.
export function reflectionRequest(threadIds: readonly string[]): string {
  return `Reflect on ${threadIds.length === 1 ? 'thread' : 'threads'} ${threadIds.join(', ')}.`;
}

// Counts rather than lists several threads, so the title stays within its length limit however many there are.
export function reflectionTitle(threadIds: readonly string[]): string {
  return threadIds.length === 1
    ? `Reflection on ${threadIds.join('')}`
    : `Reflection on ${String(threadIds.length)} threads`;
}

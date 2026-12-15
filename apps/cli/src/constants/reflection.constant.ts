// Reflection is ordinary work in its own thread; the space keeps it out of the threads it reflects on.
export const REFLECTION_SPACE = 'woolie';

// Names the threads and nothing else: the reflection skill carries the method, so it can be improved by lessons.
export function reflectionRequest(threadIds: readonly string[]): string {
  return `Reflect on ${threadIds.length === 1 ? 'thread' : 'threads'} ${threadIds.join(', ')}.`;
}

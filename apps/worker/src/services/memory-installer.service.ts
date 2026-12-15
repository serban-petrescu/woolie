import type { CurrentTaskResponse } from '@woolie/shared/api/agent/models/agent.model';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

type Memories = CurrentTaskResponse['memories'];

// Memories are files the agent reads on demand; only their titles ride in the system prompt.
export function installMemories(memoriesDir: string, memories: Memories): void {
  rmSync(memoriesDir, { recursive: true, force: true });
  mkdirSync(memoriesDir, { recursive: true });
  for (const memory of memories) {
    writeFileSync(join(memoriesDir, `${memory.name}.md`), `# ${memory.description}\n\n${memory.body}\n`);
  }
}

export function buildMemoryIndex(memoriesDir: string, memories: Memories): string | undefined {
  if (memories.length === 0) {
    return undefined;
  }
  return [
    '# Memories',
    '',
    'Facts and preferences the people you work with confirmed. Read a memory file before you rely on it.',
    '',
    ...memories.map((memory) => `- ${memory.description} (${join(memoriesDir, `${memory.name}.md`)})`),
  ].join('\n');
}

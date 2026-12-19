import type { CurrentTaskResponse } from '@woolie/shared/api/agent/models/agent.model';
import { renderSkillDocument } from '@woolie/shared/utils/skill-document.util';
import { resolve } from 'node:path';

type Skills = CurrentTaskResponse['skills'];

export interface StaleSkill {
  name: string;
  // Where the current version is installed, or undefined when the skill is no longer active.
  path: string | undefined;
}

interface ToolCall {
  type: 'toolCall';
  id: string;
  name: string;
  arguments: { path?: unknown };
}

interface ToolResult {
  role: 'toolResult';
  toolCallId: string;
  content: unknown;
}

// A resumed session still holds the text of every skill it read on earlier turns, and the model follows that text.
// A skill is stale when the last text the session read of it is no longer part of what is installed now, or when it
// is no longer installed. Containment rather than equality, because a read may cover only part of the file.
// Only reads through Pi's `read` tool are tracked, not `cat` in bash: the skill index in Pi's system prompt tells the
// model to load a skill with `read`, so that is how skills enter the session.
export function findStaleSkills(
  messages: readonly unknown[],
  options: { workdir: string; skillsDir: string; skills: Skills },
): StaleSkill[] {
  const installed = new Map(
    options.skills.map((skill) => [resolve(options.skillsDir, skill.name, 'SKILL.md'), skill] as const),
  );
  const readPaths = new Map<string, string>();
  const lastRead = new Map<string, string>();
  for (const message of messages) {
    for (const call of toolCallsOf(message)) {
      if (call.name === 'read' && typeof call.arguments.path === 'string') {
        readPaths.set(call.id, resolve(options.workdir, call.arguments.path.replace(/^@/, '')));
      }
    }
    if (isToolResult(message)) {
      const path = readPaths.get(message.toolCallId);
      if (path && isSkillFile(path, options.skillsDir)) {
        lastRead.set(path, withoutReadNotice(textOf(message.content)));
      }
    }
  }
  const stale: StaleSkill[] = [];
  for (const [path, text] of lastRead) {
    const skill = installed.get(path);
    if (!skill) {
      stale.push({ name: skillNameOf(path), path: undefined });
    } else if (!renderSkillDocument(skill).includes(text)) {
      stale.push({ name: skill.name, path });
    }
  }
  return stale;
}

// Pi's read tool appends a bracketed note when it shows only part of a file; the note is not file content.
function withoutReadNotice(text: string): string {
  return text.replace(/\n\n\[[^\n]*\]$/, '').trimEnd();
}

function isSkillFile(path: string, skillsDir: string): boolean {
  return resolve(path, '..', '..') === resolve(skillsDir) && path.endsWith('SKILL.md');
}

function skillNameOf(path: string): string {
  return resolve(path, '..').slice(resolve(path, '..', '..').length + 1);
}

function toolCallsOf(message: unknown): ToolCall[] {
  if (!isRecord(message) || message.role !== 'assistant' || !Array.isArray(message.content)) {
    return [];
  }
  return message.content.filter(
    (block): block is ToolCall =>
      isRecord(block) && block.type === 'toolCall' && typeof block.id === 'string' && isRecord(block.arguments),
  );
}

function isToolResult(message: unknown): message is ToolResult {
  return isRecord(message) && message.role === 'toolResult' && typeof message.toolCallId === 'string';
}

function textOf(content: unknown): string {
  if (typeof content === 'string') {
    return content;
  }
  if (!Array.isArray(content)) {
    return '';
  }
  return content
    .filter((block): block is { type: 'text'; text: string } => isRecord(block) && typeof block.text === 'string')
    .map((block) => block.text)
    .join('\n');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

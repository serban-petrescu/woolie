import type { CurrentTaskResponse } from '@woolie/shared/api/agent/models/agent.model';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

import { REPLY_REPROMPT_ATTEMPTS } from '../constants/reply.constant.ts';
import { REPLY_FALLBACK_NOTICE, REPLY_REPROMPT } from '../constants/worker.constant.ts';
import { findStaleSkills } from '../utils/stale-skill.util.ts';
import { modelErrorOf } from '../utils/turn-outcome.util.ts';
import { buildTurnPrompt } from '../utils/turn-prompt.util.ts';
import type { AgentApiClient } from './agent-api-client.service.ts';
import { AgentLogBufferService } from './agent-log-buffer.service.ts';
import { buildMemoryIndex, installMemories } from './memory-installer.service.ts';
import { PiHostService } from './pi-host.service.ts';
import { downloadSession, uploadSession } from './session-transfer.service.ts';
import { installSkills } from './skill-installer.service.ts';

export interface TurnRunnerOptions {
  client: AgentApiClient;
  current: CurrentTaskResponse;
  workdir: string;
  agentDir: string;
}

// One turn: restore the session, prompt Pi with the batch, enforce the reply, save the session, complete.
// Every failure after the task token exists completes the task as failed, so a thread is never left busy.
export class TurnRunnerService {
  private readonly options: TurnRunnerOptions;

  constructor(options: TurnRunnerOptions) {
    this.options = options;
  }

  async run(): Promise<void> {
    const { client, current } = this.options;
    const logs = new AgentLogBufferService(client);
    const pi = new PiHostService();
    logs.start();
    try {
      mkdirSync(this.options.agentDir, { recursive: true });
      const sessionFile = join(this.options.agentDir, 'session.jsonl');
      const skillsDir = join(this.options.agentDir, 'skills');
      installSkills(skillsDir, current.skills);
      const memoriesDir = join(this.options.agentDir, 'memories');
      installMemories(memoriesDir, current.memories);
      const memoryIndex = buildMemoryIndex(memoriesDir, current.memories);
      await downloadSession(current.session.downloadUrl, sessionFile);
      const session = await pi.start({
        workdir: this.options.workdir,
        agentDir: this.options.agentDir,
        sessionFile,
        model: current.model,
        skillsDir,
        appendSystemPrompt: memoryIndex ? [memoryIndex] : [],
        onEvent: (kind, data) => {
          logs.push(kind, data);
        },
      });
      const staleSkills = findStaleSkills(session.messages, {
        workdir: this.options.workdir,
        skillsDir,
        skills: current.skills,
      });
      await promptOrThrow(session, buildTurnPrompt(current.batch, staleSkills));
      if (current.owesReply) {
        await this.enforceReply(session);
      }
      pi.dispose();
      const saved = existsSync(sessionFile);
      if (saved) {
        await uploadSession(current.session.uploadUrl, sessionFile);
      }
      await logs.stop();
      await client.complete({ status: 'succeeded', sessionKey: saved ? current.session.uploadKey : undefined });
    } catch (error) {
      pi.dispose();
      await logs.stop();
      await client.complete({ status: 'failed', error: error instanceof Error ? error.message : 'unknown error' });
      throw error;
    }
  }

  // A human-started turn must answer. The agent is asked again on its live session before the platform speaks for it.
  private async enforceReply(session: PromptableSession): Promise<void> {
    const { client } = this.options;
    for (let attempt = 0; attempt < REPLY_REPROMPT_ATTEMPTS; attempt++) {
      if ((await client.replies()).count > 0) {
        return;
      }
      await promptOrThrow(session, REPLY_REPROMPT);
    }
    if ((await client.replies()).count === 0) {
      await client.reply({ message: REPLY_FALLBACK_NOTICE });
    }
  }
}

interface PromptableSession {
  prompt: (text: string) => Promise<void>;
  readonly messages: readonly unknown[];
}

async function promptOrThrow(session: PromptableSession, text: string): Promise<void> {
  await session.prompt(text);
  const error = modelErrorOf(session.messages);
  if (error) {
    throw new Error(`model call failed: ${error}`);
  }
}

import {
  DefaultResourceLoader,
  ModelRuntime,
  SessionManager,
  SettingsManager,
  createAgentSession,
} from '@earendil-works/pi-coding-agent';
import type { AgentSession } from '@earendil-works/pi-coding-agent';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

import {
  DEFAULT_CONTEXT_WINDOW,
  DEFAULT_MAX_OUTPUT_TOKENS,
  GATEWAY_PROVIDER_ID,
} from '../constants/worker.constant.ts';
import type { ModelTier } from '../models/turn.model.ts';

export interface PiHostOptions {
  workdir: string;
  // Pi's private state (auth, models, settings) lives here, never in the repository checkout.
  agentDir: string;
  sessionFile: string;
  model: ModelTier;
  skillsDir: string;
  // Appended to Pi's system prompt; a resumed session receives the difference, never a second copy.
  appendSystemPrompt: string[];
  onEvent: (kind: string, data: Record<string, unknown>) => void;
}

// Stock Pi through its SDK: no forks, no patches. Woolie only supplies the model, the session file, and skills.
export class PiHostService {
  private session: AgentSession | undefined;

  async start(options: PiHostOptions): Promise<AgentSession> {
    mkdirSync(options.agentDir, { recursive: true });
    const modelRuntime = await ModelRuntime.create({
      authPath: join(options.agentDir, 'auth.json'),
      modelsPath: null,
      allowModelNetwork: false,
    });
    modelRuntime.registerProvider(GATEWAY_PROVIDER_ID, {
      name: 'Model gateway',
      baseUrl: options.model.baseUrl,
      apiKey: options.model.apiKey,
      api: 'openai-completions',
      authHeader: true,
      models: [
        {
          id: options.model.model,
          name: options.model.model,
          reasoning: true,
          input: ['text', 'image'],
          contextWindow: DEFAULT_CONTEXT_WINDOW,
          maxTokens: DEFAULT_MAX_OUTPUT_TOKENS,
          cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
          // Anthropic-backed gateways reject the OpenAI `store` field.
          compat: { supportsStore: false },
        },
      ],
    });
    const model = modelRuntime.getModel(GATEWAY_PROVIDER_ID, options.model.model);
    if (!model) {
      throw new Error(`model ${options.model.model} is not registered`);
    }

    // Woolie's platform owns retries, so a failed model call fails the turn visibly instead of retrying silently.
    // The checkout is untrusted input: a branch must not be able to swap the agent's system prompt (.pi/SYSTEM.md),
    // add extensions or packages (.pi/settings.json), or slip in skills (.agents/skills). AGENTS.md still loads.
    const settingsManager = SettingsManager.inMemory({ retry: { enabled: false } }, { projectTrusted: false });
    const resourceLoader = new DefaultResourceLoader({
      cwd: options.workdir,
      agentDir: options.agentDir,
      settingsManager,
      // Only the skills the platform installed: nothing the checkout ships under .pi/ or .agents/ is loaded.
      noSkills: true,
      additionalSkillPaths: [options.skillsDir],
      appendSystemPrompt: options.appendSystemPrompt,
      noExtensions: true,
      noPromptTemplates: true,
      noThemes: true,
    });
    await resourceLoader.reload();

    const { session } = await createAgentSession({
      cwd: options.workdir,
      agentDir: options.agentDir,
      modelRuntime,
      model,
      settingsManager,
      resourceLoader,
      sessionManager: SessionManager.open(options.sessionFile, options.agentDir, options.workdir),
    });
    session.subscribe((event) => {
      options.onEvent(event.type, summarizeEvent(event));
    });
    this.session = session;
    return session;
  }

  dispose(): void {
    this.session?.dispose();
    this.session = undefined;
  }
}

// Transcripts go to the deployment's CloudWatch; streaming deltas are dropped to keep the log readable.
function summarizeEvent(event: { type: string }): Record<string, unknown> {
  if (event.type === 'message_end' || event.type === 'tool_execution_end' || event.type === 'agent_end') {
    return event;
  }
  return {};
}

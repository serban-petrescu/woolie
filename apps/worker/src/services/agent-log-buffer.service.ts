import { LOG_BATCH_SIZE, LOG_FLUSH_INTERVAL_MS } from '../constants/worker.constant.ts';
import type { AgentApiClient } from './agent-api-client.service.ts';

interface BufferedEvent {
  timestamp: number;
  kind: string;
  data: Record<string, unknown>;
}

// Ships agent events to the API (and from there to CloudWatch) in batches; nothing is printed to the CI log.
export class AgentLogBufferService {
  private readonly client: AgentApiClient;
  private readonly buffer: BufferedEvent[] = [];
  private timer: NodeJS.Timeout | undefined;

  constructor(client: AgentApiClient) {
    this.client = client;
  }

  start(): void {
    this.timer = setInterval(() => void this.flush(), LOG_FLUSH_INTERVAL_MS);
  }

  push(kind: string, data: Record<string, unknown>): void {
    if (Object.keys(data).length === 0) {
      return;
    }
    this.buffer.push({ timestamp: Date.now(), kind, data });
    if (this.buffer.length >= LOG_BATCH_SIZE) {
      void this.flush();
    }
  }

  async stop(): Promise<void> {
    clearInterval(this.timer);
    await this.flush();
  }

  private async flush(): Promise<void> {
    while (this.buffer.length > 0) {
      const events = this.buffer.splice(0, LOG_BATCH_SIZE);
      try {
        await this.client.logs({ events });
      } catch {
        // Losing a log batch must never fail the turn itself.
        return;
      }
    }
  }
}

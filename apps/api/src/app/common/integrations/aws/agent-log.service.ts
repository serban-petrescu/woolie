import {
  CloudWatchLogsClient,
  CreateLogStreamCommand,
  PutLogEventsCommand,
  ResourceAlreadyExistsException,
} from '@aws-sdk/client-cloudwatch-logs';

import type { AgentLogEvent } from '../../../agent/models/agent-log.model.ts';
import { splitIntoBatches, truncateMessage } from '../../utils/log-batch.util.ts';

export interface AgentLogSink {
  write(taskId: string, events: readonly AgentLogEvent[]): Promise<void>;
}

// Agent transcripts land in the deployment's own CloudWatch, one stream per task; CI logs never carry them.
export class AgentLogService implements AgentLogSink {
  private readonly logs: CloudWatchLogsClient;
  private readonly logGroupName: string;

  constructor(logGroupName: string, region: string) {
    this.logGroupName = logGroupName;
    this.logs = new CloudWatchLogsClient({ region });
  }

  async write(taskId: string, events: readonly AgentLogEvent[]): Promise<void> {
    if (events.length === 0) {
      return;
    }
    await this.ensureStream(taskId);
    const lines = [...events]
      .sort((a, b) => a.timestamp - b.timestamp)
      .map((event) => ({ timestamp: event.timestamp, message: truncateMessage(JSON.stringify(event)) }));
    for (const batch of splitIntoBatches(lines)) {
      await this.logs.send(
        new PutLogEventsCommand({ logGroupName: this.logGroupName, logStreamName: taskId, logEvents: batch }),
      );
    }
  }

  private async ensureStream(taskId: string): Promise<void> {
    try {
      await this.logs.send(new CreateLogStreamCommand({ logGroupName: this.logGroupName, logStreamName: taskId }));
    } catch (error) {
      if (!(error instanceof ResourceAlreadyExistsException)) {
        throw error;
      }
    }
  }
}

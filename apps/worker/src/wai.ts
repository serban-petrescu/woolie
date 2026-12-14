import { Command } from 'commander';
import { readFileSync } from 'node:fs';
import { text } from 'node:stream/consumers';

import { waiEnvironmentSchema } from './models/worker-environment.model.ts';
import { createAgentApiClient } from './services/agent-api-client.service.ts';

// The agent's only door to the platform. Every call carries the task token, so `wai` acts as this task alone.
function client() {
  const env = waiEnvironmentSchema.parse(process.env);
  return createAgentApiClient(env.WOOLIE_API_URL, env.WOOLIE_TASK_TOKEN);
}

async function readBody(file: string | undefined): Promise<string> {
  const body = (file ? readFileSync(file, 'utf8') : await text(process.stdin)).trim();
  if (body.length === 0) {
    throw new Error('the reply is empty: pass --file or pipe the text through stdin');
  }
  return body;
}

const program = new Command().name('wai').description("Woolie's agent CLI: talk to the platform from inside a task.");

program
  .command('reply')
  .description('Post a reply to the people on this thread (reads stdin unless --file is given)')
  .option('-f, --file <path>', 'read the reply from a file')
  .action(async (options: { file?: string }) => {
    const { messageId } = await client().reply({ message: await readBody(options.file) });
    console.log(messageId);
  });

program
  .command('task')
  .description('Show the task this shell is running')
  .action(async () => {
    const current = await client().currentTask();
    console.log(JSON.stringify({ task: current.task, thread: current.thread, owesReply: current.owesReply }, null, 2));
  });

program.parseAsync().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});

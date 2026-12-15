import { Command, Option } from 'commander';
import { readFileSync } from 'node:fs';
import { text } from 'node:stream/consumers';

import { waiEnvironmentSchema } from './models/worker-environment.model.ts';
import { createAgentApiClient } from './services/agent-api-client.service.ts';

// The agent's only door to the platform. Every call carries the task token, so `wai` acts as this task alone.
function client() {
  const env = waiEnvironmentSchema.parse(process.env);
  return createAgentApiClient(env.WOOLIE_API_URL, env.WOOLIE_TASK_TOKEN);
}

async function readBody(file: string | undefined, what: string): Promise<string> {
  const body = (file ? readFileSync(file, 'utf8') : await text(process.stdin)).trim();
  if (body.length === 0) {
    throw new Error(`the ${what} is empty: pass --file or pipe the text through stdin`);
  }
  return body;
}

interface ProposeOptions {
  kind: 'skill' | 'memory';
  name: string;
  description: string;
  file?: string;
  replaces?: string;
}

const program = new Command().name('wai').description("Woolie's agent CLI: talk to the platform from inside a task.");

program
  .command('reply')
  .description('Post a reply to the people on this thread (reads stdin unless --file is given)')
  .option('-f, --file <path>', 'read the reply from a file')
  .action(async (options: { file?: string }) => {
    const { messageId } = await client().reply({ message: await readBody(options.file, 'reply') });
    console.log(messageId);
  });

program
  .command('task')
  .description('Show the task this shell is running')
  .action(async () => {
    const current = await client().currentTask();
    console.log(JSON.stringify({ task: current.task, thread: current.thread, owesReply: current.owesReply }, null, 2));
  });

const lesson = program.command('lesson').description('Propose and list learned skills and memories');

lesson
  .command('propose')
  .description(
    'Propose a skill or memory (body from stdin unless --file). It takes effect only after a human approves it.',
  )
  .addOption(new Option('-k, --kind <kind>', 'what the lesson is').choices(['skill', 'memory']).makeOptionMandatory())
  .requiredOption('-n, --name <name>', 'lowercase-hyphenated name, e.g. verify-on-every-platform')
  .requiredOption(
    '-d, --description <text>',
    'one line: when a skill applies, or the fact a memory holds; shown to every future turn',
  )
  .option('-f, --file <path>', 'read the body from a file')
  .option('-r, --replaces <lessonId>', 'the active learned lesson this proposal replaces')
  .action(async (options: ProposeOptions) => {
    const { lesson: proposed } = await client().proposeLesson({
      kind: options.kind,
      name: options.name,
      description: options.description,
      body: await readBody(options.file, 'lesson body'),
      replaces: options.replaces,
    });
    console.log(proposed.id);
  });

lesson
  .command('ls')
  .description('List learned lessons, including rejected ones, so nothing is proposed twice')
  .addOption(new Option('-s, --status <status>', 'only this status').choices(['proposed', 'active', 'rejected']))
  .action(async (options: { status?: 'proposed' | 'active' | 'rejected' }) => {
    const { lessons } = await client().listLessons({ status: options.status });
    console.log(JSON.stringify(lessons, null, 2));
  });

program.parseAsync().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});

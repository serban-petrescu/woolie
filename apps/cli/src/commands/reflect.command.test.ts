import { ORPCError } from '@orpc/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { WoolieApiClient } from '../client/woolie-api-client.ts';
import { REFLECTION_SPACE } from '../constants/reflection.constant.ts';
import { reflectCommand } from './reflect.command.ts';

type ReflectContext = Parameters<typeof reflectCommand>[0];

const KNOWN = ['k7m2p9x4q2', 'a1b2c3d4e5'];

function createContextFake() {
  const threads = {
    get: vi.fn(({ threadId }: { threadId: string }) =>
      KNOWN.includes(threadId) ? Promise.resolve({}) : Promise.reject(new ORPCError('NOT_FOUND', { status: 404 })),
    ),
    create: vi.fn(() => Promise.resolve({ thread: { id: 'r9r9r9r9r9' } })),
  };
  const context: ReflectContext = { authenticatedClient: () => ({ threads }) as unknown as WoolieApiClient };
  return { context, threads };
}

async function run(context: ReflectContext, ...threadIds: string[]): Promise<void> {
  await reflectCommand(context).parseAsync(threadIds, { from: 'user' });
}

describe('reflectCommand', () => {
  afterEach(() => {
    process.exitCode = undefined;
    vi.restoreAllMocks();
  });

  it('starts one reflection thread naming every given thread once', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const { context, threads } = createContextFake();
    await run(context, 'k7m2p9x4q2', 'a1b2c3d4e5', 'k7m2p9x4q2');
    expect(threads.create).toHaveBeenCalledExactlyOnceWith({
      space: REFLECTION_SPACE,
      title: 'Reflection on 2 threads',
      message: 'Reflect on threads k7m2p9x4q2, a1b2c3d4e5.',
    });
  });

  it('still reflects on a single thread', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const { context, threads } = createContextFake();
    await run(context, 'k7m2p9x4q2');
    expect(threads.create).toHaveBeenCalledExactlyOnceWith({
      space: REFLECTION_SPACE,
      title: 'Reflection on k7m2p9x4q2',
      message: 'Reflect on thread k7m2p9x4q2.',
    });
  });

  it('rejects malformed ids before asking the API anything', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { context, threads } = createContextFake();
    await run(context, 'k7m2p9x4q2', 'bad');
    expect(error).toHaveBeenCalledWith('Not thread ids: bad.');
    expect(threads.get).not.toHaveBeenCalled();
    expect(threads.create).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(1);
  });

  it('creates nothing when any thread is unknown', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { context, threads } = createContextFake();
    await run(context, 'k7m2p9x4q2', 'zzzzzzzzzz');
    expect(threads.create).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(1);
  });
});

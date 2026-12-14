import { describe, expect, it, vi } from 'vitest';

import { DEFAULT_SPACES } from '../constants/default-spaces.constant.ts';
import type { SpaceRepositoryPort } from '../models/space-repository.model.ts';
import { SpaceService } from './space.service.ts';

describe('SpaceService.ensureDefaults', () => {
  it('inserts every default space owned by the given user, with fresh ids', async () => {
    const repository = {
      listAll: vi.fn<SpaceRepositoryPort['listAll']>(),
      findBySlug: vi.fn<SpaceRepositoryPort['findBySlug']>(),
      insertMissingBySlug: vi.fn<SpaceRepositoryPort['insertMissingBySlug']>().mockResolvedValue(2),
    } satisfies SpaceRepositoryPort;

    await expect(new SpaceService(repository).ensureDefaults('usr_000000000001')).resolves.toBe(2);

    const inserted = repository.insertMissingBySlug.mock.calls[0]?.[0] ?? [];
    expect(inserted.map((space) => space.slug)).toEqual(DEFAULT_SPACES.map((space) => space.slug));
    expect(inserted.every((space) => space.ownerUserId === 'usr_000000000001')).toBe(true);
    expect(inserted.every((space) => /^spc_[0-9a-z]{12}$/.test(space.id))).toBe(true);
  });
});

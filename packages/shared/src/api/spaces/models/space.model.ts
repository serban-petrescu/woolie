import { z } from 'zod';

export const spaceResponseSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  description: z.string(),
});

export const listSpacesResponseSchema = z.object({
  spaces: z.array(spaceResponseSchema),
});

export type SpaceResponse = z.infer<typeof spaceResponseSchema>;
export type ListSpacesResponse = z.infer<typeof listSpacesResponseSchema>;

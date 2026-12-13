import { oc } from '@orpc/contract';
import { z } from 'zod';

export const userSchema = z.object({
  id: z.string(),
  email: z.string(),
  displayName: z.string(),
});

export const spaceSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  description: z.string(),
});

export const authConfigSchema = z.object({
  region: z.string(),
  cognitoDomain: z.url(),
  clientId: z.string(),
});

export type User = z.infer<typeof userSchema>;
export type Space = z.infer<typeof spaceSchema>;
export type AuthConfig = z.infer<typeof authConfigSchema>;

export const PUBLIC_PATHS: ReadonlySet<string> = new Set(['/v1/auth-config']);

export const contract = {
  authConfig: oc.route({ method: 'GET', path: '/v1/auth-config' }).output(authConfigSchema),
  me: oc.route({ method: 'GET', path: '/v1/me' }).output(z.object({ user: userSchema })),
  spaces: {
    list: oc.route({ method: 'GET', path: '/v1/spaces' }).output(z.object({ spaces: z.array(spaceSchema) })),
  },
};

export type Contract = typeof contract;

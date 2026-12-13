import { ORPCError, implement } from '@orpc/server';
import { contract } from '@woolie/shared/contract';
import { asc } from 'drizzle-orm';

import type { TokenVerifier } from './auth/cognito.ts';
import type { ApiConfig } from './config.ts';
import type { Database } from './db/client.ts';
import { spaces } from './db/schema.ts';
import { type UserRow, resolveUser } from './modules/users.ts';

export interface RequestContext {
  config: ApiConfig;
  db: Database;
  verifier: TokenVerifier;
  token: string | undefined;
}

const os = implement(contract).$context<RequestContext>();

const authenticated = os.middleware(async ({ context, next }) => {
  if (!context.token) {
    throw new ORPCError('UNAUTHORIZED');
  }
  let user: UserRow;
  try {
    const identity = await context.verifier.verify(context.token);
    user = await resolveUser(context.db, identity);
  } catch {
    throw new ORPCError('UNAUTHORIZED');
  }
  return next({ context: { user } });
});

export const router = os.router({
  authConfig: os.authConfig.handler(({ context }) => ({
    region: context.config.AWS_REGION,
    cognitoDomain: context.config.COGNITO_DOMAIN,
    clientId: context.config.COGNITO_CLIENT_ID,
  })),
  me: os.me.use(authenticated).handler(({ context }) => ({
    user: { id: context.user.id, email: context.user.email, displayName: context.user.displayName },
  })),
  spaces: {
    list: os.spaces.list.use(authenticated).handler(async ({ context }) => {
      const rows = await context.db.select().from(spaces).orderBy(asc(spaces.slug));
      return {
        spaces: rows.map((row) => ({ id: row.id, slug: row.slug, name: row.name, description: row.description })),
      };
    }),
  },
});

import { OpenAPIHandler } from '@orpc/openapi/fetch';
import { Hono } from 'hono';

import { bearerToken } from './auth/cognito.ts';
import { type RequestContext, router } from './router.ts';

export type AppDependencies = Omit<RequestContext, 'token'>;

export function createApp(deps: AppDependencies): Hono {
  const handler = new OpenAPIHandler(router);
  const app = new Hono();

  app.get('/health', (c) => c.json({ ok: true }));

  app.all('/v1/*', async (c) => {
    const { matched, response } = await handler.handle(c.req.raw, {
      context: { ...deps, token: bearerToken(c.req.header('authorization')) },
    });
    return matched ? response : c.json({ error: 'not_found' }, 404);
  });

  // Fail closed: any path outside a known plane is rejected before reaching a handler.
  app.notFound((c) => c.json({ error: 'not_found' }, 404));
  app.onError((error, c) => {
    console.error(JSON.stringify({ level: 'error', message: 'unhandled', name: error.name }));
    return c.json({ error: 'internal' }, 500);
  });

  return app;
}

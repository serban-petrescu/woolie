import { OpenAPIHandler } from '@orpc/openapi/fetch';
import type { Router } from '@orpc/server';
import type { WoolieContract } from '@woolie/shared/api/woolie.contract';
import type { Hono } from 'hono';

import { API_PLANE_PREFIXES } from '../constants/api-paths.constant.ts';
import type { ApiContext } from '../orpc/context.ts';
import { toOrpcError } from '../orpc/error-mapping.ts';

// Typed against the shared contract so a module router that is missing or mis-shaped fails to compile.
export type WoolieRouter = Router<WoolieContract, ApiContext>;

export function mountOrpc(app: Hono, router: WoolieRouter): void {
  const handler = new OpenAPIHandler(router, {
    clientInterceptors: [
      async (options) => {
        try {
          return await options.next();
        } catch (error) {
          throw toOrpcError(error);
        }
      },
    ],
  });
  for (const prefix of API_PLANE_PREFIXES) {
    app.use(`${prefix}/*`, async (c, next) => {
      const { matched, response } = await handler.handle(c.req.raw, { context: { headers: c.req.raw.headers } });
      if (matched) {
        return response;
      }
      await next();
      return undefined;
    });
  }
}

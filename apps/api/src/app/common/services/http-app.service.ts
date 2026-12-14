import { Hono } from 'hono';

import { HEALTH_PATH } from '../constants/api-paths.constant.ts';
import { toLoggableError } from '../utils/error-log.util.ts';
import { getAppLogger } from '../utils/logger.util.ts';

const logger = getAppLogger('http-app');

export class HttpAppService {
  build(): Hono {
    const app = new Hono();
    app.get(HEALTH_PATH, (c) => c.json({ ok: true }));
    // Fail closed: anything a router did not claim is a 404, never a fall-through.
    app.notFound((c) => c.json({ error: 'not_found' }, 404));
    app.onError((error, c) => {
      logger.error('unhandled request error', { error: toLoggableError(error) });
      return c.json({ error: 'internal' }, 500);
    });
    return app;
  }
}

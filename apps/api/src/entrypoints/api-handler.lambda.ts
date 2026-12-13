import { handle } from '@hono/aws-lambda';

import { buildApiAppFromEnvironment } from './containers/api.container.ts';

export const handler = handle(buildApiAppFromEnvironment());

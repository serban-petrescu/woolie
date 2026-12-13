import { oc } from '@orpc/contract';

import { authConfigResponseSchema } from '../models/auth-config.model.ts';

export const authConfigContract = {
  get: oc
    .route({ method: 'GET', path: '/v1/auth-config', summary: 'Public sign-in configuration for clients' })
    .output(authConfigResponseSchema),
};

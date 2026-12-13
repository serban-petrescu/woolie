import { oc } from '@orpc/contract';

import { getCurrentUserResponseSchema } from '../models/user.model.ts';

export const userContract = {
  me: oc.route({ method: 'GET', path: '/v1/me', summary: 'The signed-in user' }).output(getCurrentUserResponseSchema),
};

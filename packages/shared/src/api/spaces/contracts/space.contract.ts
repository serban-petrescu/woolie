import { oc } from '@orpc/contract';

import { listSpacesResponseSchema } from '../models/space.model.ts';

export const spaceContract = {
  list: oc.route({ method: 'GET', path: '/v1/spaces', summary: 'List spaces' }).output(listSpacesResponseSchema),
};

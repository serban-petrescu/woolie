import { authConfigContract } from './auth-config/contracts/auth-config.contract.ts';
import { spaceContract } from './spaces/contracts/space.contract.ts';
import { userContract } from './users/contracts/user.contract.ts';

export const woolieContract = {
  authConfig: authConfigContract,
  users: userContract,
  spaces: spaceContract,
};

export type WoolieContract = typeof woolieContract;

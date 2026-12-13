import type { AuthContext } from '../models/auth-context.model.ts';

export interface ApiContext {
  headers: Headers;
}

export interface AuthenticatedApiContext extends ApiContext {
  auth: AuthContext;
}

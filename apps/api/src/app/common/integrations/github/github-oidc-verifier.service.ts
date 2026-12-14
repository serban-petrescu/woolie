import { createRemoteJWKSet, jwtVerify } from 'jose';

import { GITHUB_OIDC_ISSUER, GITHUB_OIDC_JWKS_URL } from '../../../agent/constants/agent.constant.ts';
import { type GithubOidcClaims, githubOidcClaimsSchema } from '../../../agent/models/github-oidc.model.ts';
import { UnauthorizedError } from '../../utils/errors.ts';

export interface GithubOidcVerifier {
  verify(token: string, audience: string): Promise<GithubOidcClaims>;
}

// Created once per container so GitHub's signing keys are fetched and cached, not refetched per request.
const githubJwks = createRemoteJWKSet(new URL(GITHUB_OIDC_JWKS_URL));

export class GithubOidcVerifierService implements GithubOidcVerifier {
  async verify(token: string, audience: string): Promise<GithubOidcClaims> {
    try {
      const { payload } = await jwtVerify(token, githubJwks, { issuer: GITHUB_OIDC_ISSUER, audience });
      return githubOidcClaimsSchema.parse(payload);
    } catch (error) {
      throw new UnauthorizedError('invalid GitHub OIDC token', { cause: error });
    }
  }
}

import { CognitoJwtVerifier } from 'aws-jwt-verify';

import { type Identity, identitySchema } from '../../../users/models/identity.model.ts';
import { UnauthorizedError } from '../../utils/errors.ts';

export interface TokenVerifier {
  verify(token: string): Promise<Identity>;
}

// Woolie accepts only ID tokens: they carry the verified email that keys users.
export class CognitoTokenVerifierService implements TokenVerifier {
  private readonly verifier;

  constructor(userPoolId: string, clientId: string) {
    this.verifier = CognitoJwtVerifier.create({ userPoolId, clientId, tokenUse: 'id' });
  }

  async verify(token: string): Promise<Identity> {
    const payload = await this.verifier.verify(token).catch((error: unknown) => {
      throw new UnauthorizedError('invalid token', { cause: error });
    });
    if (!payload.email_verified) {
      throw new UnauthorizedError('email is not verified');
    }
    return identitySchema.parse({ sub: payload.sub, email: payload.email });
  }
}

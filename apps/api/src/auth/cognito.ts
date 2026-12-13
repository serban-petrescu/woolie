import { CognitoJwtVerifier } from 'aws-jwt-verify';

export interface Identity {
  sub: string;
  email: string;
}

export interface TokenVerifier {
  verify(token: string): Promise<Identity>;
}

export function createCognitoVerifier(userPoolId: string, clientId: string): TokenVerifier {
  // ID tokens carry the email claim; access tokens do not, and we key users by verified email.
  const verifier = CognitoJwtVerifier.create({ userPoolId, clientId, tokenUse: 'id' });
  return {
    async verify(token) {
      const payload = await verifier.verify(token);
      const email = payload.email;
      if (typeof email !== 'string' || !payload.email_verified) {
        throw new Error('token has no verified email');
      }
      return { sub: payload.sub, email: email.toLowerCase() };
    },
  };
}

export function bearerToken(header: string | undefined): string | undefined {
  const match = /^Bearer\s+(.+)$/i.exec(header ?? '');
  return match?.[1];
}

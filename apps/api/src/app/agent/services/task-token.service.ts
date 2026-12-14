import { SECRET_NAMES } from '@woolie/shared/constants/secret.constant';
import { SignJWT, jwtVerify } from 'jose';

import type { SecretReader } from '../../common/integrations/aws/secret-config.service.ts';
import { taskTokenSecretSchema } from '../../common/models/secret-config.model.ts';
import { UnauthorizedError } from '../../common/utils/errors.ts';
import { TASK_TOKEN_AUDIENCE, TASK_TOKEN_ISSUER, TASK_TOKEN_TTL_SECONDS } from '../constants/agent.constant.ts';
import { type TaskTokenClaims, taskTokenClaimsSchema } from '../models/task-token.model.ts';

export interface TaskTokenVerifier {
  verify(token: string): Promise<TaskTokenClaims>;
}

export class TaskTokenService implements TaskTokenVerifier {
  private readonly secrets: SecretReader;

  constructor(secrets: SecretReader) {
    this.secrets = secrets;
  }

  async issue(claims: TaskTokenClaims): Promise<string> {
    return new SignJWT({ ...claims })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuer(TASK_TOKEN_ISSUER)
      .setAudience(TASK_TOKEN_AUDIENCE)
      .setSubject(claims.taskId)
      .setIssuedAt()
      .setExpirationTime(`${String(TASK_TOKEN_TTL_SECONDS)}s`)
      .sign(await this.key());
  }

  async verify(token: string): Promise<TaskTokenClaims> {
    try {
      const { payload } = await jwtVerify(token, await this.key(), {
        issuer: TASK_TOKEN_ISSUER,
        audience: TASK_TOKEN_AUDIENCE,
        algorithms: ['HS256'],
      });
      return taskTokenClaimsSchema.parse(payload);
    } catch (error) {
      throw new UnauthorizedError('invalid task token', { cause: error });
    }
  }

  private async key(): Promise<Uint8Array> {
    const { signingKey } = await this.secrets.read(SECRET_NAMES.taskToken, taskTokenSecretSchema);
    return new TextEncoder().encode(signingKey);
  }
}

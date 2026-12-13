import { SSMProvider } from '@aws-lambda-powertools/parameters/ssm';
import { type SecretName, secretParameterName } from '@woolie/shared/constants/secret.constant';
import type { z } from 'zod';

// Short enough that a rotated secret takes effect within minutes, long enough to skip SSM on hot paths.
const SECRET_CACHE_SECONDS = 300;

export interface SecretReader {
  read<TSchema extends z.ZodType>(name: SecretName, schema: TSchema): Promise<z.infer<TSchema>>;
}

export class SecretConfigService implements SecretReader {
  private readonly provider: SSMProvider;
  private readonly envName: string;

  constructor(envName: string, region: string) {
    this.envName = envName;
    this.provider = new SSMProvider({ clientConfig: { region } });
  }

  async read<TSchema extends z.ZodType>(name: SecretName, schema: TSchema): Promise<z.infer<TSchema>> {
    const parameterName = secretParameterName(this.envName, name);
    const value = await this.provider.get(parameterName, {
      decrypt: true,
      transform: 'json',
      maxAge: SECRET_CACHE_SECONDS,
    });
    if (value === undefined) {
      throw new Error(`secret ${parameterName} is not configured`);
    }
    // The value is never logged: a parse failure reports only which secret is malformed.
    const parsed = schema.safeParse(value);
    if (!parsed.success) {
      throw new Error(`secret ${parameterName} does not match its expected shape`);
    }
    return parsed.data;
  }
}

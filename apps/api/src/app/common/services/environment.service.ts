import type { z } from 'zod';

export class EnvironmentService<TEnvironment extends Record<string, unknown>> {
  private readonly values: TEnvironment;

  constructor(schema: z.ZodType<TEnvironment>, overrides: Partial<TEnvironment> = {}) {
    this.values = schema.parse({ ...process.env, ...overrides });
  }

  get<TKey extends keyof TEnvironment>(key: TKey): NonNullable<TEnvironment[TKey]> {
    const value = this.values[key];
    if (value === undefined || value === null) {
      throw new Error(`missing environment variable ${String(key)}`);
    }
    return value;
  }

  getOptional<TKey extends keyof TEnvironment>(key: TKey): TEnvironment[TKey] | undefined {
    return this.values[key];
  }
}

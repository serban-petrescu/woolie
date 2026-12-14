// SSM SecureString names, relative to /woolie/<env>/. Infra grants read access to the prefix; the API reads them.
export const SECRET_NAMES = {
  githubApp: 'github/app',
  githubWorker: 'github/worker',
  modelGateway: 'model-gateway',
  taskToken: 'task-token',
} as const;

export type SecretName = (typeof SECRET_NAMES)[keyof typeof SECRET_NAMES];

export function secretParameterPrefix(envName: string): string {
  return `/woolie/${envName}/`;
}

export function secretParameterName(envName: string, name: SecretName): string {
  return `${secretParameterPrefix(envName)}${name}`;
}

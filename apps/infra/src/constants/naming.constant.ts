export const PROJECT_TAG = 'project';
export const PROJECT_NAME = 'woolie';
export const ENV_TAG = 'woolie:env';

export function sharedStackName(stage: string): string {
  return `WoolieShared-${stage}`;
}

export function appStackName(envName: string): string {
  return `WoolieApp-${envName}`;
}

export function ssmParameterName(scope: string, ...parts: string[]): string {
  return ['', PROJECT_NAME, scope, ...parts].join('/');
}

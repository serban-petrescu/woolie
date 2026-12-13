export interface StageConfig {
  // Owns one AWS account and its long-lived shared resources (the Cognito pool).
  stage: string;
  account: string;
  region: string;
}

export interface EnvironmentConfig extends StageConfig {
  // One deployable copy of the app inside a stage: `dev`, `prod`, or an ephemeral `pr<N>`.
  envName: string;
  // Persistent environments retain data on stack deletion and enable deletion protection.
  persistent: boolean;
}

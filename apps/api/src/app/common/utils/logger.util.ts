import { Logger } from '@aws-lambda-powertools/logger';

const rootLogger = new Logger({ serviceName: 'woolie' });

export type AppLogger = Logger;

export function getAppLogger(name: string): AppLogger {
  return rootLogger.createChild({ serviceName: name });
}

import { InvalidArgumentsError } from './errors.ts';

const SQL_IDENTIFIER = /^[a-z_][a-z0-9_]{0,62}$/;
const IAM_ROLE_ARN = /^arn:aws:iam::\d{12}:role\/[\w+=,.@/-]+$/;

export function assertSqlIdentifier(value: string): string {
  if (!SQL_IDENTIFIER.test(value)) {
    throw new InvalidArgumentsError(`not a safe SQL identifier: ${value}`);
  }
  return value;
}

export function assertIamRoleArn(value: string): string {
  if (!IAM_ROLE_ARN.test(value)) {
    throw new InvalidArgumentsError('not an IAM role ARN');
  }
  return value;
}

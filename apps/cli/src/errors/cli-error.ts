// An expected failure with a message fit for the user; anything else is reported as unexpected.
export class CliError extends Error {
  override readonly name = 'CliError';
}

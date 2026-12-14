// Every table name starts with the prefix of the module that owns it; products built on Woolie register their own.
export const TABLE_PREFIXES = ['core_'] as const;

export const PII_TABLE_SUFFIX = '_pii';

// Structured personal data may only live in *_pii tables. Free text (message bodies) is out of scope for this check.
export const PII_COLUMN_NAMES: ReadonlySet<string> = new Set([
  'email',
  'display_name',
  'first_name',
  'last_name',
  'full_name',
  'phone',
  'phone_number',
  'address',
  'birth_date',
  'date_of_birth',
  'national_id',
  'tax_id',
]);

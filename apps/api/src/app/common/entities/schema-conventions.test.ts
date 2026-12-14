import { is } from 'drizzle-orm';
import { PgTable, getTableConfig } from 'drizzle-orm/pg-core';
import { describe, expect, it } from 'vitest';

import { PII_COLUMN_NAMES, PII_TABLE_SUFFIX, TABLE_PREFIXES } from '../constants/table-prefix.constant.ts';
import * as entities from './all-entities.ts';

const tables = Object.values(entities)
  .filter((value) => is(value, PgTable))
  .map((table) => getTableConfig(table));

describe('schema conventions', () => {
  it('registers at least one table', () => {
    expect(tables.length).toBeGreaterThan(0);
  });

  it.each(tables.map((table) => [table.name, table] as const))('%s carries a module prefix', (name) => {
    expect(TABLE_PREFIXES.some((prefix) => name.startsWith(prefix))).toBe(true);
  });

  it.each(tables.map((table) => [table.name, table] as const))(
    '%s keeps personal data in *_pii tables',
    (name, table) => {
      if (name.endsWith(PII_TABLE_SUFFIX)) {
        return;
      }
      const piiColumns = table.columns.map((column) => column.name).filter((column) => PII_COLUMN_NAMES.has(column));
      expect(piiColumns).toEqual([]);
    },
  );
});

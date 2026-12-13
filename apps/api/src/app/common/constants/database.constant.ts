export const DATABASE_ENGINES = ['dsql', 'postgres'] as const;

export const WOOLIE_SCHEMA = 'woolie';
export const DSQL_DATABASE_NAME = 'postgres';
export const DSQL_ADMIN_USER = 'admin';

// Kept outside the app schema so a migration may create or alter that schema itself.
export const MIGRATIONS_SCHEMA = 'woolie_migrations';
export const MIGRATIONS_TABLE = 'applied_statements';

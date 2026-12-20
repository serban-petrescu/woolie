import js from '@eslint/js';
import prettierConfig from 'eslint-config-prettier';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Configuration is parsed once into a Zod model, so only the code that builds that model may read the environment.
const PROCESS_ENV_READERS = [
  'apps/api/src/app/common/services/environment.service.ts',
  'apps/worker/src/launcher.ts',
  'apps/worker/src/wai.ts',
  'apps/cli/src/auth/services/credentials-store.service.ts',
  'apps/infra/bin/woolie.ts',
];

const processEnvMessage = 'Read configuration through the Zod environment model, not process.env.';
const processEnvImport = { name: 'node:process', importNames: ['env'], message: processEnvMessage };

// A later config object replaces a rule's options rather than merging them, so every override restates the full list.
function restrictedImports(...paths) {
  return ['error', { paths: [processEnvImport, { ...processEnvImport, name: 'process' }, ...paths] }];
}

// CDK code runs on every developer's machine, so it must not depend on a shell.
const childProcessMessage = 'CDK code runs on macOS, Windows, and Linux; do the work in Node or the tool API instead.';

export default tseslint.config(
  { ignores: ['**/dist/**', '**/node_modules/**', '**/cdk.out/**', '**/coverage/**', '.local/**'] },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      globals: globals.node,
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'no-restricted-imports': restrictedImports(),
      'no-restricted-properties': ['error', { object: 'process', property: 'env', message: processEnvMessage }],
      'no-restricted-syntax': [
        'error',
        {
          selector: 'TSPropertySignature > TSTypeAnnotation > TSUndefinedKeyword',
          message:
            'A member typed only `undefined` pads a variant; give each kind its own type and carry the data next to the union.',
        },
      ],
    },
  },
  { files: PROCESS_ENV_READERS, rules: { 'no-restricted-properties': 'off' } },
  {
    files: ['apps/infra/**'],
    rules: {
      'no-restricted-imports': restrictedImports(
        { name: 'node:child_process', message: childProcessMessage },
        { name: 'child_process', message: childProcessMessage },
      ),
    },
  },
  { files: ['**/*.js'], ...tseslint.configs.disableTypeChecked },
  prettierConfig,
);

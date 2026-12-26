import { defineConfig, globalIgnores } from 'eslint/config'
import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import reactHooks from 'eslint-plugin-react-hooks'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import { importX } from 'eslint-plugin-import-x'
import storybook from 'eslint-plugin-storybook'
import globals from 'globals'
import { join, relative, sep } from 'node:path'
import ts from 'typescript'

// The strict scope (#1167): packages/react/tsconfig.strict.json is the single
// source of the files held to strict, type-checked analysis. They are its root
// files, as TypeScript resolves them.
const strictTsconfig = join(
  import.meta.dirname,
  'packages/react/tsconfig.strict.json',
)
const strictFiles = ts
  .getParsedCommandLineOfConfigFile(
    strictTsconfig,
    {},
    {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
        throw new Error(
          ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'),
        )
      },
    },
  )
  .fileNames.map((file) =>
    relative(import.meta.dirname, file)
      .split(sep)
      .join('/'),
  )

export default defineConfig([
  globalIgnores([
    '**/dist/**',
    '**/node_modules/**',
    '**/storybook-static/**',
    '**/storybook-static-modal-css/**',
    '**/.vite/**',
    '**/.cache/**',
    '**/.pnpm-store/**',
    'handoffs/**',
    'patches/**',
    'tmp/**',
  ]),

  // JS/JSX files (non-TS)
  {
    files: ['**/*.{js,mjs,cjs,jsx}'],
    extends: [js.configs.recommended],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.es2021,
      },
    },
    rules: {
      'no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'no-console': 'warn',
    },
  },

  // TS/TSX files
  {
    files: ['**/*.{ts,tsx,mts,cts}'],
    extends: [tseslint.configs.recommended],
    languageOptions: {
      parser: tseslint.parser,
      globals: {
        ...globals.browser,
        ...globals.es2021,
      },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'no-unused-vars': 'off',
    },
  },

  // Strict, type-checked rules for the root files of the strict tsconfig
  // (#1167). The React hooks rules are set here too, for the `.ts` files that
  // the JSX block below does not match.
  {
    files: strictFiles,
    extends: [tseslint.configs.strictTypeChecked],
    plugins: { 'react-hooks': reactHooks },
    rules: { ...reactHooks.configs.recommended.rules },
    languageOptions: {
      parserOptions: {
        project: strictTsconfig,
        tsconfigRootDir: join(import.meta.dirname, 'packages/react'),
      },
    },
  },

  // Type-checked rules for the tooling TypeScript. The project service finds
  // each file's tsconfig.json, which for the root's files refers to
  // tsconfig.tooling.json.
  {
    files: ['packages/tooling/**/*.ts', 'scripts/**/*.ts', 'vitest.config.ts'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      globals: {
        ...globals.node,
      },
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },

  // Plain JSX files, such as the React examples beside the HTML fixtures, need
  // the JSX syntax switched on; TS/TSX files get it from the TypeScript parser.
  {
    files: ['**/*.jsx'],
    languageOptions: {
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
  },

  // React hooks + a11y for JSX/TSX files
  {
    files: ['**/*.{jsx,tsx}'],
    plugins: {
      'react-hooks': reactHooks,
      'jsx-a11y': jsxA11y,
    },
    settings: {
      react: { version: 'detect' },
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...jsxA11y.configs?.recommended?.rules,
      // Official lists such as Icon list render role="list" on a list that
      // has list-style: none, because Safari and VoiceOver drop list
      // semantics without it; their fixtures and component pages require it.
      // Keeps the rule's default nav exception. Approved by a person for ul
      // and ol during spec #916 (#795's pull request records it).
      'jsx-a11y/no-redundant-roles': [
        'error',
        { nav: ['navigation'], ul: ['list'], ol: ['list'] },
      ],
    },
  },

  // Table's scrollable container must render tabindex="0" on a <div>: the
  // fixture fixtures/table/scrollable.html and the scrollable-focus guarantee
  // in components/table.md require it, so a keyboard user can scroll it.
  // Approved by a person for this file only (#792).
  {
    files: ['packages/react/src/components/Table/Table.tsx'],
    rules: {
      'jsx-a11y/no-noninteractive-tabindex': 'off',
    },
  },

  // Story files
  {
    files: ['**/*.stories.{ts,tsx,js,jsx}'],
    extends: [...storybook.configs['flat/recommended']],
    rules: {
      'storybook/no-renderer-packages': 'off',
    },
  },

  // Config/scripts files (Node context, no-console allowed)
  {
    files: [
      '**/scripts/**',
      '**/*.config.{js,mjs,cjs,ts}',
      '**/.storybook/**',
      'behavior-contracts/**/*.mjs',
    ],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
    rules: {
      'no-console': 'off',
    },
  },

  // Workspaces meet only through their package names and declared
  // dependencies, in every linted file, tests included.
  {
    files: ['**/*.{js,mjs,cjs,jsx,ts,tsx,mts,cts}'],
    plugins: { 'import-x': importX },
    rules: {
      'import-x/no-relative-packages': 'error',
      'import-x/no-extraneous-dependencies': 'error',
    },
  },

  // The fixtures are read only through `@pathableai/fixtures` (its reader), never
  // by a path into the fixtures workspace. An import by package name passes;
  // this zone rejects an import of a path inside fixtures/ from any file
  // outside it.
  {
    files: ['**/*.{js,mjs,cjs,jsx,ts,tsx,mts,cts}'],
    plugins: { 'import-x': importX },
    rules: {
      'import-x/no-restricted-paths': [
        'error',
        {
          zones: [
            {
              target: [
                './!(fixtures)/**/*',
                './*.{js,mjs,cjs,jsx,ts,tsx,mts,cts}',
              ],
              from: './fixtures/**/*',
              message:
                'Read the fixtures through `@pathableai/fixtures`, not by a path into the fixtures workspace.',
            },
          ],
        },
      ],
    },
  },

  // The React examples (`<state>.jsx`) import `@pathableai/react`, which the
  // fixtures data workspace must not declare. The harness compiles and imports
  // them and declares it, so its manifest is the one these files are checked
  // against. The rule stays an error.
  {
    files: ['fixtures/**/*.jsx'],
    rules: {
      'import-x/no-extraneous-dependencies': [
        'error',
        { packageDir: [join(import.meta.dirname, 'harness')] },
      ],
    },
  },

  // The bundler smoke app's consumer sources resolve against the packed
  // packages its test installs, not against declared dependencies, so they are
  // left out of no-extraneous-dependencies only (maintainer-approved scope,
  // #1323). no-relative-packages still applies to them.
  {
    files: ['apps/bundler-smoke/src/**'],
    rules: {
      'import-x/no-extraneous-dependencies': 'off',
    },
  },

  // Root config files that need node context
  {
    files: ['eslint.config.js'],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
  },
])

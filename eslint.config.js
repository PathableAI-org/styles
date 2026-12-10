import { defineConfig, globalIgnores } from 'eslint/config'
import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import reactHooks from 'eslint-plugin-react-hooks'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import { importX } from 'eslint-plugin-import-x'
import storybook from 'eslint-plugin-storybook'
import globals from 'globals'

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

  // The component pages are read through the @pathableai/component-pages
  // package, never by a path into components/ (components/README.md, "Reading
  // pages from code"). An import by package name passes; this zone rejects an
  // import of a path inside components/ from any file outside it.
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
                './!(components)/**/*',
                './*.{js,mjs,cjs,jsx,ts,tsx,mts,cts}',
              ],
              from: './components/**/*',
              message:
                'Read the component pages through @pathableai/component-pages, not by a path into components/.',
            },
          ],
        },
      ],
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

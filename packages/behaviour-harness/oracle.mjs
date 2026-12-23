/**
 * The behaviour oracle: the files that define what every interactive
 * implementation is judged against. A person approves every change to them
 * (docs/testing/behaviour-specifications.md#who-approves). This is the one
 * list; `scripts/guardrail-paths.mjs` spreads it into the guardrail paths, and
 * the oracle guard (`oracle-guard.mjs`) flags a pull request that changes an
 * oracle path together with behaviour code.
 *
 * Patterns use the syntax of `guardrailPaths`: a trailing `/` is a directory
 * prefix, `**\/` matches any leading directories, and `*` matches any run of
 * characters within one path segment. This
 * module imports nothing, so the repository root can import it cheaply.
 */

/** @type {{ pattern: string, kind: string }[]} */
export const oraclePaths = [
  {
    pattern: 'components/pages/*.feature',
    kind: 'behaviour specification',
  },
  {
    pattern: 'packages/behaviour-harness/registry.mjs',
    kind: 'step registry',
  },
  {
    pattern: 'packages/behaviour-harness/definitions.mjs',
    kind: 'step definitions',
  },
  {
    pattern: 'packages/behaviour-harness/walk-config.mjs',
    kind: 'invariant bounds configuration',
  },
  {
    pattern: 'packages/behaviour-harness/targets.mjs',
    kind: 'conformance target discovery',
  },
  {
    pattern: 'packages/behaviour-harness/targets/',
    kind: 'conformance target declarations',
  },
  {
    pattern: 'packages/behaviour-harness/target.mjs',
    kind: 'conformance target contract',
  },
  {
    pattern: 'packages/behaviour-harness/react-target-names.mjs',
    kind: 'React conformance target listing',
  },
  {
    pattern: 'packages/behaviour-harness/axe-rules.mjs',
    kind: 'shared accessibility rule definition',
  },
  {
    pattern: 'packages/react/stryker.config.mjs',
    kind: 'mutation-testing configuration',
  },
  {
    pattern: 'packages/react/vitest.mutation.config.ts',
    kind: 'mutation-testing test configuration',
  },
  {
    pattern: 'packages/behaviour-harness/markup-contract.mjs',
    kind: 'contract-check rules',
  },
]

const globSource = (pattern) =>
  pattern
    .split(/(\*\*\/|\*)/)
    .map((part) => {
      if (part === '**/') return '(?:.*/)?'
      if (part === '*') return '[^/]*'
      return part.replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    })
    .join('')

/**
 * The one glob matcher, shared with `scripts/guardrail-paths.mjs`: whether a
 * repository-relative path matches one pattern. A pattern ending in `/` is a
 * directory prefix; otherwise `**\/` matches any leading directories and `*`
 * any run of characters within one path segment.
 *
 * @param {string} path
 * @param {string} pattern
 */
export const matchesPattern = (path, pattern) =>
  pattern.endsWith('/')
    ? path.startsWith(pattern)
    : new RegExp(`^${globSource(pattern)}$`).test(path)

/**
 * The oracle paths a repository-relative path matches, as `{ pattern, kind }`
 * entries.
 *
 * @param {string} path
 */
export const oracleMatches = (path) =>
  oraclePaths.filter(({ pattern }) => matchesPattern(path, pattern))

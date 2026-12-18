/**
 * The behaviour oracle: the files that define what every interactive
 * implementation is judged against. A person approves every change to them
 * (docs/testing/behaviour-specifications.md#who-approves). This is the one
 * list; `scripts/guardrail-paths.mjs` spreads it into the guardrail paths, and
 * the oracle guard (`oracle-guard.mjs`) flags a pull request that changes an
 * oracle path together with behaviour code.
 *
 * Patterns use the syntax of `guardrailPaths`: a trailing `/` is a directory
 * prefix, and `*` matches any run of characters within one path segment. This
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
    kind: 'conformance target declarations',
  },
  {
    pattern: 'packages/behaviour-harness/target.mjs',
    kind: 'conformance target contract',
  },
  {
    pattern: 'packages/behaviour-harness/axe-rules.mjs',
    kind: 'shared accessibility rule definition',
  },
  {
    pattern: 'packages/behaviour-harness/stryker.config.mjs',
    kind: 'mutation-testing configuration and threshold',
  },
  {
    pattern: 'packages/behaviour-harness/contract/',
    kind: 'contract-check rules',
  },
]

const globSource = (pattern) =>
  pattern
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('[^/]*')

/**
 * Whether a repository-relative path matches one oracle pattern.
 *
 * @param {string} path
 * @param {string} pattern
 */
export const matchesOraclePattern = (path, pattern) =>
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
  oraclePaths.filter(({ pattern }) => matchesOraclePattern(path, pattern))

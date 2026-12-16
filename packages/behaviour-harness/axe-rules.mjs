/**
 * The axe rules switched off wherever axe runs over component markup, defined
 * once so the fixture accessibility check (`harness/axe.mjs`, which imports
 * this as `@pathableai/behaviour-harness/axe-rules`) and the behaviour
 * harness's walks use the same set.
 *
 * Only page-level rules are off, because a fixture is a fragment of a page,
 * not a page; fixtures/README.md gives the reason for each.
 */

/** Page-level rules that cannot apply to a fragment; see fixtures/README.md. */
export const DISABLED_RULES = [
  'region',
  'landmark-one-main',
  'page-has-heading-one',
]

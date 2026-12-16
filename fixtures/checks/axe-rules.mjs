/**
 * The axe rules the fixture accessibility check switches off, defined once so
 * every check that runs axe over component markup uses the same set: the
 * fixture check (`harness/axe.mjs`) and the behaviour harness's walks.
 *
 * Only page-level rules are off, because a fixture is a fragment of a page,
 * not a page; fixtures/README.md gives the reason for each.
 */

/** Page-level rules that cannot apply to a fragment; see README.md. */
export const DISABLED_RULES = [
  'region',
  'landmark-one-main',
  'page-has-heading-one',
]

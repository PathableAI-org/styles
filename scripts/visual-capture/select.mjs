/**
 * Fixture selection for the visual capture, as "What it captures" in
 * docs/engineering/visual-review.md sets it. Pure functions only, so the rules
 * are tested without building the styles.
 */

import { classesIn, modulesFor } from '../../fixtures/harness/modules.mjs'

/** The viewports the capture renders each fixture at. */
export const VIEWPORTS = {
  mobile: { width: 375, height: 812 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1280, height: 900 },
}

/** The viewport names, in capture order. */
export const VIEWPORT_NAMES = Object.keys(VIEWPORTS)

/** The conditions every captured fixture gets, then the diff's own. */
export function stageOneConditions(diffConditions) {
  return ['default', ...diffConditions]
}

/**
 * The conditions captured only where `default` differs: `focus` and
 * `text-200`, less any stage one already captured.
 */
export function stageTwoConditions(stageOne) {
  return ['focus', 'text-200'].filter(
    (condition) => !stageOne.includes(condition),
  )
}

/** Every condition a re-capture takes, once each. */
export function recaptureConditions(diffConditions) {
  const stageOne = stageOneConditions(diffConditions)
  return [...stageOne, ...stageTwoConditions(stageOne)]
}

/**
 * Choose the fixtures to capture.
 *
 * - `head`, `base`: `[{ fixture, html }]`, the fixture files at each revision
 *   (a fixture is `<folder>/<file>`)
 * - `changedFixtures`: a Set of fixture IDs the diff added or modified
 * - `modules`: `[{ name, selectors }]`, the changed modules; `selectors` is
 *   `string[][]` (the classes each changed selector requires) or `null`
 * - `manifests`: `{ base, head }`, the parsed dist/css/manifest.json files
 * - `everyFixture`: a reason every head fixture is chosen, or `null`
 *
 * Returns `{ automatic: [{ fixture, new, reasons }], removed: [fixture] }`,
 * both sorted by fixture ID. A removed fixture is never chosen.
 */
export function chooseFixtures({
  head,
  base,
  changedFixtures,
  modules,
  manifests,
  everyFixture,
}) {
  const inBase = new Set(base.map((entry) => entry.fixture))
  const inHead = new Set(head.map((entry) => entry.fixture))
  const automatic = []
  for (const { fixture, html } of head) {
    const reasons = []
    const isNew = !inBase.has(fixture)
    if (isNew) reasons.push('New fixture file.')
    if (changedFixtures.has(fixture)) reasons.push('Its HTML changed.')
    if (everyFixture) reasons.push(everyFixture)
    if (modules.length > 0) {
      const classes = classesIn(html)
      for (const { name, selectors } of modules) {
        const manifest = manifests.head?.modules.some(
          (module) => module.name === name,
        )
          ? manifests.head
          : manifests.base
        const touched =
          selectors === null
            ? Boolean(manifest) && modulesFor(html, manifest).includes(name)
            : selectors.some((needed) =>
                needed.every((cls) => classes.has(cls)),
              )
        if (touched) reasons.push(`Module "${name}" changed.`)
      }
    }
    if (reasons.length > 0) automatic.push({ fixture, new: isNew, reasons })
  }
  const byId = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
  automatic.sort((a, b) => byId(a.fixture, b.fixture))
  const removed = [...inBase].filter((id) => !inHead.has(id)).sort(byId)
  return { automatic, removed }
}

/**
 * The verdict of a capture run: `review` when any step errored or any pair
 * differs or is new, otherwise `no-difference`. Removed fixtures never count.
 */
export function captureVerdict({ errors, pairs }) {
  return errors.length > 0 ||
    pairs.some((pair) => pair.status === 'different' || pair.status === 'new')
    ? 'review'
    : 'no-difference'
}

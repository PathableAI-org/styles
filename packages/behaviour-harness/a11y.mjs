/**
 * The accessibility check of a walk: axe with the fixture check's rules (the
 * shared `DISABLED_RULES`), run once per distinct DOM state.
 */

import AxeBuilder from '@axe-core/playwright'
import { DISABLED_RULES } from '@pathableai/fixtures/axe-rules'

/** One line per failing rule result and node. */
function describe(kind, rules) {
  return rules.flatMap((rule) =>
    rule.nodes.map(
      (node) =>
        `${kind} ${rule.id} (${rule.impact ?? 'no impact'}) on ${node.target.join(' ')}: ${rule.help}`,
    ),
  )
}

/**
 * An axe checker. Its cache is keyed by the serialized document, so keep one
 * for a whole run: a state seen before, in any sequence, is not run again.
 * Any violation or incomplete result fails, as the fixture check does.
 */
export function createAxeChecker() {
  /** @type {Map<string, string[]>} Each distinct DOM state's problems. */
  const states = new Map()
  return {
    /** The number of times axe has run: one per distinct DOM state. */
    get runs() {
      return states.size
    },
    /** Throws, listing the problems, when the page's current state fails axe. */
    async check(page) {
      const dom = await page.evaluate(() => document.documentElement.outerHTML)
      if (!states.has(dom)) {
        const results = await new AxeBuilder({ page })
          .disableRules(DISABLED_RULES)
          .analyze()
        states.set(dom, [
          ...describe('violation', results.violations),
          ...describe('incomplete result', results.incomplete),
        ])
      }
      const problems = states.get(dom)
      if (problems.length > 0) {
        throw new Error(
          `axe found ${problems.length} problem(s):\n${problems.join('\n')}`,
        )
      }
    },
  }
}

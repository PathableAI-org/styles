/**
 * The accessibility check of a walk: axe with the fixture check's rules (the
 * shared `DISABLED_RULES`), run once per distinct DOM state.
 */

import AxeBuilder from '@axe-core/playwright'

import { DISABLED_RULES } from './axe-rules.mjs'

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
 * An axe checker. Its cache is keyed by the serialized document and the
 * focused element, so keep one
 * for a whole run: a state seen before, in any sequence, is not run again.
 * Any violation or incomplete result fails, as the fixture check does.
 */
export function createAxeChecker() {
  /** @type {Map<string, string[]>} Each distinct DOM state's problems. */
  const states = new Map()
  let runs = 0
  return {
    /** The number of times axe has analyzed the page. */
    get runs() {
      return runs
    },
    /** Throws, listing the problems, when the page's current state fails axe. */
    async check(page) {
      // The state is the serialized document plus where focus is, so a state
      // that differs only by focus (and so by :focus styles) is analyzed too.
      const dom = await page.evaluate(() => {
        const all = [...document.querySelectorAll('*')]
        return `${all.indexOf(document.activeElement)}\n${document.documentElement.outerHTML}`
      })
      if (!states.has(dom)) {
        runs += 1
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

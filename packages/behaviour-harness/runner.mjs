/**
 * Runs step text through the registry's definitions: the one path both
 * scenarios and walks use.
 */

import { focusFacts } from './focus-facts.mjs'
import { definitions } from './definitions.mjs'
import { parameterTypes, registry } from './registry.mjs'
import { compilePatterns, patternKinds } from './steps.mjs'

/** The pages whose file choosers are already handled. */
const chooserPages = new WeakSet()

/**
 * Handles every file chooser `page` opens, by choosing nothing. Enter or Space
 * on a focused file input opens one; with a listener, Playwright keeps the
 * browser from showing it. It is a precaution: a run in headless Chromium does
 * not hang without it. The runs that drive a page call this before they do.
 */
export function dismissFileChoosers(page) {
  if (chooserPages.has(page)) return
  chooserPages.add(page)
  page.on('filechooser', () => {})
}

/** A step runner over the registry and its definitions. */
export function createRunner() {
  const kinds = patternKinds(registry)
  const { expressions } = compilePatterns(
    registry.map((entry) => entry.pattern),
    parameterTypes,
  )

  /** The registry pattern `text` matches and its arguments. */
  function match(text) {
    const matches = expressions
      .map(({ pattern, expression }) => ({
        pattern,
        args: expression.match(text),
      }))
      .filter((each) => each.args)
    if (matches.length !== 1) {
      throw new Error(
        `the step "${text}" matches ${matches.length} registry entries, not one`,
      )
    }
    return matches[0]
  }

  return {
    match,
    /** Runs one step against `world`; throws when its outcome does not hold. */
    async run(world, text) {
      const { pattern, args } = match(text)
      const values = args.map((arg) => arg.getValue(null))
      if (kinds.get(pattern) === 'action') {
        const facts = await world.page.evaluate(focusFacts)
        world.lastAction = { text, pattern, args: values, ...facts }
      }
      await definitions[pattern](world, ...values)
    },
  }
}

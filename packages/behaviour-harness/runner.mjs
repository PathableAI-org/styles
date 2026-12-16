/**
 * Runs step text through the registry's definitions: the one path both
 * scenarios and walks use.
 */

import { definitions } from './definitions.mjs'
import { parameterTypes, registry } from './registry.mjs'
import { compilePatterns } from './steps.mjs'

/** A step runner over the registry and its definitions. */
export function createRunner() {
  const kinds = new Map(registry.map((entry) => [entry.pattern, entry.kind]))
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
        const focusedBefore = await world.page.evaluate(() => {
          const active = document.activeElement
          return Boolean(active) && active !== document.body
        })
        world.lastAction = { text, pattern, args: values, focusedBefore }
      }
      await definitions[pattern](world, ...values)
    },
  }
}

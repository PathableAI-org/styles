/**
 * Shared CSS load hooks for the checks that import the built
 * `@pathableai/react` in Node (react-parity.mjs, react-server-render.mjs).
 */

import { registerHooks } from 'node:module'

const cssImports = new Set<string>()
const importGraph = new Map<string, Set<string>>()
let hooksRegistered = false

/**
 * Makes a `.css` import resolve to an empty module and records its URL, so a
 * built package that imports its CSS still loads in Node.
 */
export function registerCssHooks(): void {
  if (hooksRegistered) return
  hooksRegistered = true
  registerHooks({
    resolve(specifier, context, nextResolve) {
      const result = nextResolve(specifier, context)
      if (context.parentURL) {
        if (!importGraph.has(context.parentURL)) {
          importGraph.set(context.parentURL, new Set())
        }
        importGraph.get(context.parentURL)?.add(result.url)
      }
      return result
    },
    load(url, context, nextLoad) {
      if (new URL(url).pathname.endsWith('.css')) {
        cssImports.add(url)
        return {
          format: 'module',
          source: 'export default {}',
          shortCircuit: true,
        }
      }
      return nextLoad(url, context)
    },
  })
}

/** Every import edge resolved so far: a Map from parent URL to a Set of child URLs. */
export function recordedImportGraph(): Map<string, Set<string>> {
  return importGraph
}

/** The CSS files imported so far by the packages the examples use, sorted URLs. */
export function recordedCssImports(): Array<string> {
  return [...cssImports].sort()
}

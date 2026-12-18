/**
 * The strict scope of the behaviour code (#1167): the modules the strict
 * tsconfig lists, which ESLint also holds to the strict type-checked rules.
 * `packages/react/tsconfig.strict.json` is the single list of the scope.
 */

import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ESLint } from 'eslint'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'
import ts from 'typescript'

const DEFAULT_ROOT = fileURLToPath(new URL('../..', import.meta.url))
const STRICT_TSCONFIG = 'packages/react/tsconfig.strict.json'
const REACT_PACKAGE = 'packages/react/package.json'
const FLAGS = [
  'strict',
  'noUncheckedIndexedAccess',
  'exactOptionalPropertyTypes',
]

/**
 * @typedef {{ module: string, missing: string[] }} Outside
 */

/**
 * The names of the rules a config object list turns on.
 *
 * @param {any[]} configs
 * @returns {string[]}
 */
function enabledRules(configs) {
  /** @type {Set<string>} */
  const names = new Set()
  for (const config of configs) {
    for (const [name, entry] of Object.entries(config.rules ?? {})) {
      const level = Array.isArray(entry) ? entry[0] : entry
      if (level !== 'off' && level !== 0) names.add(name)
    }
  }
  return [...names]
}

/**
 * Whether a resolved rule entry is on.
 *
 * @param {any} entry
 */
function isOn(entry) {
  const level = Array.isArray(entry) ? entry[0] : entry
  return level !== undefined && level !== 'off' && level !== 0
}

/**
 * Returns the modules outside the strict scope, each with what is missing.
 *
 * @param {string[]} modules repository-relative POSIX paths
 * @param {string} [root] the repository root
 * @param {{ tsconfig?: string }} [options] the strict tsconfig, relative to the root
 * @returns {Promise<Outside[]>}
 */
export async function modulesOutsideStrictScope(
  modules,
  root = DEFAULT_ROOT,
  options = {},
) {
  const tsconfig = resolve(root, options.tsconfig ?? STRICT_TSCONFIG)
  const parsed = ts.getParsedCommandLineOfConfigFile(
    tsconfig,
    {},
    {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
        throw new Error(
          ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'),
        )
      },
    },
  )
  const rootNames = new Set(
    (parsed?.fileNames ?? []).map((name) => resolve(name)),
  )
  const compilerOptions = parsed?.options ?? {}
  const missingFlags = FLAGS.filter(
    (flag) => /** @type {any} */ (compilerOptions)[flag] !== true,
  )

  const required = [
    ...enabledRules(/** @type {any[]} */ (tseslint.configs.strictTypeChecked)),
    ...Object.keys(reactHooks.configs.recommended.rules),
  ]
  const eslint = new ESLint({ cwd: root })

  /** @type {Outside[]} */
  const outside = []
  for (const module of modules) {
    /** @type {string[]} */
    const missing = []
    if (!rootNames.has(resolve(root, module))) {
      missing.push(`not a root file of ${options.tsconfig ?? STRICT_TSCONFIG}`)
    }
    for (const flag of missingFlags) missing.push(`compiler flag ${flag}`)

    const config = await eslint.calculateConfigForFile(join(root, module))
    const rules = config?.rules ?? {}
    const off = required.filter((name) => !isOn(rules[name]))
    if (off.length > 0) missing.push(`lint rules off: ${off.join(', ')}`)
    const project = config?.languageOptions?.parserOptions?.project
    const projects = [project].flat().filter(Boolean)
    if (!projects.some((entry) => resolve(root, entry) === tsconfig)) {
      missing.push('parser project is not the strict tsconfig')
    }
    if (missing.length > 0) outside.push({ module, missing })
  }
  return outside
}

/**
 * Whether the React package's typecheck script runs the strict tsconfig.
 *
 * @param {string} [root] the repository root
 * @returns {boolean}
 */
export function typecheckRunsStrict(root = DEFAULT_ROOT) {
  const manifest = JSON.parse(readFileSync(join(root, REACT_PACKAGE), 'utf8'))
  return String(manifest.scripts?.typecheck ?? '').includes(
    'tsc -p tsconfig.strict.json',
  )
}

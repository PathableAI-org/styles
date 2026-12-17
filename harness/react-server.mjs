/**
 * Server-safe check: every React example renders as a React Server Component
 * with no client boundary.
 *
 *   node harness/react-server.mjs [folder …]    default: every component folder
 *
 * Each `fixtures/<folder>/<state>.jsx` is compiled as react-parity.mjs does,
 * then checked two ways:
 *
 * - a `'use client'` scan: for each name an example imports from
 *   `@pathableai/react`, the module that defines it is found from the built
 *   entry the package's `exports` names, by following re-exports, and every
 *   module reachable from there by relative static imports (plus the entry and
 *   the re-export path) must have no `'use client'` directive, except the
 *   modules of `ALLOWED_CLIENT_MODULES`, where the scan stops. The set of
 *   built modules with the directive must also equal that allowlist exactly;
 * - a server render: a child Node process started with
 *   `--conditions=react-server` renders each example with React's Flight
 *   renderer (`react-server-dom-parcel`), which reports through a result file so
 *   the components' own output cannot corrupt it, where state, effects and event
 *   handlers fail by construction. An allowed client module is rendered as
 *   client references, so what an example passes to it renders on the server.
 *
 * With no React examples the check passes; with examples and no built package
 * it fails naming the build.
 */

import { spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

import {
  REACT_PACKAGE,
  parseReactExample,
  readFixtures,
} from '@pathableai/fixtures'
import ts from 'typescript'

import {
  fixturesFromArgv,
  foldersFromArgv,
  packageRoot,
} from './fixtures-root.mjs'
import { compileReactExample } from '@pathableai/component-docs/react-render'
import { findBuiltPackageEntry } from './react-parity.mjs'

const BUILD_COMMAND = 'pnpm --filter @pathableai/react build'
const RENDER_SCRIPT = join(
  dirname(fileURLToPath(import.meta.url)),
  'react-server-render.mjs',
)

/**
 * The built modules, relative to the package root, that may hold client code:
 * the accordion's state owner and its two internal parts. The one exception to
 * the server-safe rule (components/pages/accordion.md).
 */
export const ALLOWED_CLIENT_MODULES = [
  'dist/components/Accordion/Accordion.js',
  'dist/components/Accordion/AccordionButton.js',
  'dist/components/Accordion/AccordionPanel.js',
]

const parsed = new Map()

function parse(file) {
  if (!parsed.has(file)) {
    parsed.set(
      file,
      ts.createSourceFile(
        file,
        readFileSync(file, 'utf8'),
        ts.ScriptTarget.ES2022,
        true,
      ),
    )
  }
  return parsed.get(file)
}

/** The built file a relative specifier names, or undefined. */
function resolveRelative(from, specifier) {
  if (!specifier.startsWith('.')) return undefined
  const base = resolve(dirname(from), specifier)
  for (const candidate of [
    base,
    `${base}.js`,
    `${base}.mjs`,
    join(base, 'index.js'),
  ]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) {
      return /\.m?js$/u.test(candidate) ? candidate : undefined
    }
  }
  return undefined
}

function isExported(statement) {
  return ts
    .getModifiers(statement)
    ?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword)
}

/** Whether the module declares `name` as an export of its own. */
function declaresExport(file, name) {
  for (const statement of parse(file).statements) {
    if (ts.isExportDeclaration(statement) && !statement.moduleSpecifier) {
      const clause = statement.exportClause
      if (
        clause &&
        ts.isNamedExports(clause) &&
        clause.elements.some((element) => element.name.text === name)
      ) {
        return true
      }
    } else if (isExported(statement)) {
      if (ts.isVariableStatement(statement)) {
        if (
          statement.declarationList.declarations.some(
            (declaration) => declaration.name.getText() === name,
          )
        ) {
          return true
        }
      } else if (statement.name?.text === name) {
        return true
      }
    }
  }
  return false
}

/**
 * The modules from `file` down to the one defining export `name`, following
 * `export … from`, `export * from` and import-then-`export { }`; or undefined
 * when `name` is not found.
 */
export function exportPath(file, name, seen = new Set()) {
  const key = `${file}:${name}`
  if (seen.has(key)) return undefined
  seen.add(key)
  const statements = parse(file).statements
  const follow = (specifier, exported) => {
    const target = resolveRelative(file, specifier)
    const rest = target && exportPath(target, exported, seen)
    return rest ? [file, ...rest] : undefined
  }
  for (const statement of statements) {
    if (
      ts.isExportDeclaration(statement) &&
      statement.moduleSpecifier &&
      statement.exportClause &&
      ts.isNamedExports(statement.exportClause)
    ) {
      const element = statement.exportClause.elements.find(
        (candidate) => candidate.name.text === name,
      )
      if (element) {
        const found = follow(
          statement.moduleSpecifier.text,
          element.propertyName?.text ?? name,
        )
        if (found) return found
      }
    }
  }
  for (const statement of statements) {
    if (
      ts.isExportDeclaration(statement) &&
      !statement.moduleSpecifier &&
      statement.exportClause &&
      ts.isNamedExports(statement.exportClause)
    ) {
      const element = statement.exportClause.elements.find(
        (candidate) => candidate.name.text === name,
      )
      if (element) {
        const local = element.propertyName?.text ?? name
        for (const other of statements) {
          const bindings =
            ts.isImportDeclaration(other) && other.importClause?.namedBindings
          if (bindings && ts.isNamedImports(bindings)) {
            const imported = bindings.elements.find(
              (candidate) => candidate.name.text === local,
            )
            if (imported) {
              const found = follow(
                other.moduleSpecifier.text,
                imported.propertyName?.text ?? local,
              )
              if (found) return found
            }
          }
        }
      }
    }
  }
  if (declaresExport(file, name)) return [file]
  for (const statement of statements) {
    if (
      ts.isExportDeclaration(statement) &&
      statement.moduleSpecifier &&
      !statement.exportClause
    ) {
      const found = follow(statement.moduleSpecifier.text, name)
      if (found) return found
    }
  }
  return undefined
}

/** Relative modules statically imported or re-exported by `file`. */
function staticDependencies(file) {
  const dependencies = []
  for (const statement of parse(file).statements) {
    if (
      (ts.isImportDeclaration(statement) ||
        ts.isExportDeclaration(statement)) &&
      statement.moduleSpecifier
    ) {
      const target = resolveRelative(file, statement.moduleSpecifier.text)
      if (target) dependencies.push(target)
    }
  }
  return dependencies
}

/**
 * Every module reachable from `starts` by relative static imports. The scan
 * stops at a module `stops` names: it is listed, its imports are not followed.
 */
function reachable(starts, stops = () => false) {
  const seen = new Set()
  const queue = [...starts]
  while (queue.length > 0) {
    const file = queue.shift()
    if (seen.has(file)) continue
    seen.add(file)
    if (!stops(file)) queue.push(...staticDependencies(file))
  }
  return [...seen]
}

/** Every built `.js` module under `dir`. */
function builtModules(dir) {
  const files = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) files.push(...builtModules(path))
    else if (/\.m?js$/u.test(entry.name)) files.push(path)
  }
  return files
}

const posix = (path) => path.split('\\').join('/')

/**
 * Problems with the set of built modules that carry `'use client'`: it must
 * equal `allowed` (paths relative to `root`).
 */
export function clientModuleSetProblems(root, allowed) {
  const dist = join(root, 'dist')
  const found = existsSync(dist)
    ? builtModules(dist)
        .filter(hasUseClient)
        .map((file) => posix(relative(root, file)))
    : []
  const problems = []
  for (const file of found.filter((each) => !allowed.includes(each))) {
    problems.push(`'use client' directive in ${file}, which is not allowed`)
  }
  for (const file of allowed.filter((each) => !found.includes(each))) {
    problems.push(`${file} has no 'use client' directive, but is allowed`)
  }
  return problems.sort()
}

/** The names a built module exports. */
function exportedNames(file) {
  const names = []
  for (const statement of parse(file).statements) {
    if (ts.isExportDeclaration(statement) && !statement.moduleSpecifier) {
      const clause = statement.exportClause
      if (clause && ts.isNamedExports(clause)) {
        names.push(...clause.elements.map((element) => element.name.text))
      }
    } else if (isExported(statement)) {
      if (ts.isVariableStatement(statement)) {
        names.push(
          ...statement.declarationList.declarations.map((declaration) =>
            declaration.name.getText(),
          ),
        )
      } else if (statement.name) names.push(statement.name.text)
    }
  }
  return names.filter((name) => name !== 'default')
}

function hasUseClient(file) {
  for (const statement of parse(file).statements) {
    if (!ts.isExpressionStatement(statement)) return false
    if (!ts.isStringLiteral(statement.expression)) return false
    if (statement.expression.text === 'use client') return true
  }
  return false
}

/** The directory holding the package.json that owns `entry`. */
export function owningPackageRoot(entry) {
  for (let dir = dirname(entry); ; dir = dirname(dir)) {
    if (existsSync(join(dir, 'package.json'))) return dir
    if (dirname(dir) === dir) return dirname(entry)
  }
}

/** 'use client' errors for one example's imported names. */
function scanExample(where, names, entry, root, allowed) {
  const errors = []
  const isAllowed = (file) => allowed.includes(posix(relative(root, file)))
  for (const name of names) {
    const path = exportPath(entry, name) ?? [entry]
    const modules = [
      ...new Set([entry, ...path, ...reachable(path.slice(-1), isAllowed)]),
    ]
    for (const file of modules) {
      if (hasUseClient(file) && !isAllowed(file)) {
        errors.push(
          `${where}: ${name}: 'use client' directive in ${posix(relative(root, file))}`,
        )
        break
      }
    }
  }
  return errors
}

function renderInChild(modules, root, resultFile, clientModules) {
  const result = spawnSync(
    process.execPath,
    ['--conditions=react-server', RENDER_SCRIPT, resultFile],
    {
      input: JSON.stringify({ modules, packageRoot: root, clientModules }),
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    },
  )
  const output = `stderr: ${result.stderr?.trim() ?? ''}; stdout: ${(result.stdout ?? '').trim().slice(0, 500)}`
  if (result.error || result.status !== 0) {
    return {
      errors: [
        `server render failed (${result.error?.message ?? `exit ${result.status}`}): ${output}`,
      ],
      outputs: {},
    }
  }
  try {
    return JSON.parse(readFileSync(resultFile, 'utf8'))
  } catch {
    return {
      errors: [`server render left no readable result file: ${output}`],
      outputs: {},
    }
  }
}

/**
 * Checks the React examples of the folders. Options as for checkReactParity:
 * - `root`: where the folders are read from;
 * - `moduleDir`: where compiled examples are written and imported from
 *   (default: a cache folder inside the fixtures package);
 * - `allowedClientModules`: the built modules allowed to hold client code,
 *   relative to the package root (default: ALLOWED_CLIENT_MODULES);
 * - `checkClientModuleSet`: whether the set of built modules with
 *   `'use client'` must equal `allowedClientModules` (default: true);
 * - `outputs`: an object the check fills with each example's server output,
 *   keyed `<folder>/<state>.jsx`;
 * - `packageBuilt`: whether to treat `@pathableai/react` as built, which only
 *   decides the not-built failure (default: whether findBuiltPackageEntry()
 *   finds a built entry from `moduleDir`).
 * Returns `{ checked, errors }`.
 */
export async function checkReactServer(
  folders,
  {
    root,
    moduleDir,
    packageBuilt,
    allowedClientModules = ALLOWED_CLIENT_MODULES,
    checkClientModuleSet = true,
    outputs = {},
  } = {},
) {
  const examples = readFixtures(root, { folders }).flatMap(
    ({ folder, examples: states }) =>
      [...states].map(([state, { source }]) => ({
        folder,
        file: `${state}.jsx`,
        source,
      })),
  )
  if (examples.length === 0) return { checked: 0, errors: [] }

  const base =
    moduleDir ?? join(packageRoot, 'node_modules', '.cache', 'react-server')
  mkdirSync(base, { recursive: true })
  const entry = findBuiltPackageEntry(base)
  const built = packageBuilt === undefined ? entry !== undefined : packageBuilt
  if (!built) {
    return {
      checked: 0,
      errors: [
        `React examples exist, but ${REACT_PACKAGE} is not built where the fixtures package resolves it; run \`${BUILD_COMMAND}\``,
      ],
    }
  }

  const realEntry = entry && realpathSync(entry)
  const packageDir = realEntry && owningPackageRoot(realEntry)
  const dir = mkdtempSync(join(base, 'run-'))
  const errors = []
  const modules = []
  try {
    for (const { folder, file, source } of examples) {
      const where = `${folder}/${file}`
      const compiled = compileReactExample(source)
      const { imports } = parseReactExample(source)
      if (!compiled.code) {
        for (const error of compiled.errors) errors.push(`${where}: ${error}`)
        continue
      }
      if (realEntry) {
        errors.push(
          ...scanExample(
            where,
            imports,
            realEntry,
            packageDir,
            allowedClientModules,
          ),
        )
      }
      const path = join(dir, `${folder}--${file.replace(/\.jsx$/u, '')}.mjs`)
      writeFileSync(path, compiled.code)
      modules.push({ where, path, imports: [...new Set(imports)] })
    }
    if (modules.length > 0) {
      const root = packageDir ?? base
      const clientModules = allowedClientModules
        .map((file) => join(root, file))
        .filter((file) => existsSync(file))
        .map((file) => ({ path: file, exports: exportedNames(file) }))
      const rendered = renderInChild(
        modules,
        root,
        join(dir, 'result.json'),
        clientModules,
      )
      errors.push(...rendered.errors)
      Object.assign(outputs, rendered.outputs)
    }
    if (packageDir && checkClientModuleSet) {
      for (const problem of clientModuleSetProblems(
        packageDir,
        allowedClientModules,
      )) {
        errors.push(`${REACT_PACKAGE}: ${problem}`)
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
  return { checked: modules.length, errors }
}

async function main(argv) {
  const named = foldersFromArgv(argv)
  const { checked, errors } = await checkReactServer(named, {
    root: fixturesFromArgv(argv),
  })
  for (const error of errors)
    process.stderr.write(`[fixtures:react-server] ${error}\n`)
  if (checked === 0 && errors.length === 0) {
    process.stdout.write(
      '[fixtures:react-server] no React examples; nothing to check\n',
    )
    return
  }
  process.stdout.write(
    `[fixtures:react-server] ${checked} example(s) rendered; ${errors.length} problem(s)\n`,
  )
  if (errors.length > 0) process.exitCode = 1
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1])
) {
  main(process.argv.slice(2)).catch((error) => {
    process.stderr.write(`[fixtures:react-server] ${error.message}\n`)
    process.exitCode = 1
  })
}

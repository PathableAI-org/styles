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
 *   the re-export path) must have no `'use client'` directive;
 * - a server render: a child Node process started with
 *   `--conditions=react-server` renders each example with React's Flight
 *   renderer (`react-server-dom-parcel`), which reports through a result file so
 *   the components' own output cannot corrupt it, where state, effects and event
 *   handlers fail by construction.
 *
 * With no React examples the check passes; with examples and no built package
 * it fails naming the build.
 */

import { spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

import ts from 'typescript'

import {
  foldersFromArgs,
  fixturesRoot,
  packageRoot,
  reactExampleFiles,
} from './folders.mjs'
import { REACT_PACKAGE } from './react-examples.mjs'
import { compileReactExample, findBuiltPackageEntry } from './react-parity.mjs'

const BUILD_COMMAND = 'pnpm --filter @pathableai/react build'
const RENDER_SCRIPT = join(
  dirname(fileURLToPath(import.meta.url)),
  'react-server-render.mjs',
)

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
function exportPath(file, name, seen = new Set()) {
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

/** Every module reachable from `starts` by relative static imports. */
function reachable(starts) {
  const seen = new Set()
  const queue = [...starts]
  while (queue.length > 0) {
    const file = queue.shift()
    if (seen.has(file)) continue
    seen.add(file)
    queue.push(...staticDependencies(file))
  }
  return [...seen]
}

function hasUseClient(file) {
  for (const statement of parse(file).statements) {
    if (!ts.isExpressionStatement(statement)) return false
    if (!ts.isStringLiteral(statement.expression)) return false
    if (statement.expression.text === 'use client') return true
  }
  return false
}

/** The names an example imports from the React package. */
function importedNames(source) {
  const file = ts.createSourceFile(
    'example.jsx',
    source,
    ts.ScriptTarget.ES2022,
    true,
    ts.ScriptKind.JSX,
  )
  const names = []
  for (const statement of file.statements) {
    const bindings =
      ts.isImportDeclaration(statement) &&
      statement.moduleSpecifier.text === REACT_PACKAGE &&
      statement.importClause?.namedBindings
    if (bindings && ts.isNamedImports(bindings)) {
      for (const element of bindings.elements) {
        names.push(element.propertyName?.text ?? element.name.text)
      }
    }
  }
  return names
}

/** The directory holding the package.json that owns `entry`. */
function owningPackageRoot(entry) {
  for (let dir = dirname(entry); ; dir = dirname(dir)) {
    if (existsSync(join(dir, 'package.json'))) return dir
    if (dirname(dir) === dir) return dirname(entry)
  }
}

/** 'use client' errors for one example's imported names. */
function scanExample(where, source, entry, root) {
  const errors = []
  for (const name of importedNames(source)) {
    const path = exportPath(entry, name) ?? [entry]
    const modules = [...new Set([entry, ...path, ...reachable(path.slice(-1))])]
    for (const file of modules) {
      if (hasUseClient(file)) {
        errors.push(
          `${where}: ${name}: 'use client' directive in ${relative(root, file).split('\\').join('/')}`,
        )
        break
      }
    }
  }
  return errors
}

function renderInChild(modules, root, resultFile) {
  const result = spawnSync(
    process.execPath,
    ['--conditions=react-server', RENDER_SCRIPT, resultFile],
    {
      input: JSON.stringify({ modules, packageRoot: root }),
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    },
  )
  const output = `stderr: ${result.stderr?.trim() ?? ''}; stdout: ${(result.stdout ?? '').trim().slice(0, 500)}`
  if (result.error || result.status !== 0) {
    return [
      `server render failed (${result.error?.message ?? `exit ${result.status}`}): ${output}`,
    ]
  }
  try {
    return JSON.parse(readFileSync(resultFile, 'utf8')).errors
  } catch {
    return [`server render left no readable result file: ${output}`]
  }
}

/**
 * Checks the React examples of the folders. Options as for checkReactParity:
 * - `root`: where the folders are read from;
 * - `moduleDir`: where compiled examples are written and imported from
 *   (default: a cache folder inside the fixtures package);
 * - `packageBuilt`: whether to treat `@pathableai/react` as built, which only
 *   decides the not-built failure (default: whether findBuiltPackageEntry()
 *   finds a built entry from `moduleDir`).
 * Returns `{ checked, errors }`.
 */
export async function checkReactServer(
  folders,
  { root = fixturesRoot, moduleDir, packageBuilt } = {},
) {
  const examples = folders
    .filter((folder) => existsSync(join(root, folder)))
    .flatMap((folder) =>
      reactExampleFiles(folder, root).map((file) => ({ folder, file })),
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
    for (const { folder, file } of examples) {
      const where = `${folder}/${file}`
      const source = readFileSync(join(root, folder, file), 'utf8')
      const compiled = compileReactExample(source)
      if (!compiled.code) {
        for (const error of compiled.errors) errors.push(`${where}: ${error}`)
        continue
      }
      if (realEntry) {
        errors.push(...scanExample(where, source, realEntry, packageDir))
      }
      const path = join(dir, `${folder}--${file.replace(/\.jsx$/u, '')}.mjs`)
      writeFileSync(path, compiled.code)
      modules.push({ where, path })
    }
    if (modules.length > 0) {
      errors.push(
        ...renderInChild(modules, packageDir ?? base, join(dir, 'result.json')),
      )
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
  return { checked: modules.length, errors }
}

async function main(argv) {
  const folders = foldersFromArgs(argv)
  const { checked, errors } = await checkReactServer(folders)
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

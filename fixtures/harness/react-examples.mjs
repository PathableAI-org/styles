/**
 * React examples: `fixtures/<folder>/<state>.jsx`, the React counterpart of
 * the HTML fixture `<state>.html` beside it.
 *
 * An example is named imports from `@pathableai/react` followed by one JSX
 * expression (a fragment for several roots). This module parses the format
 * with the TypeScript compiler and checks it; it never renders an example.
 *
 * The check functions are pure: they take the example source and the set of
 * public exports of `@pathableai/react`, so tests inject one. Only
 * readPublicExports() reads the built package.
 */

import { existsSync } from 'node:fs'

import ts from 'typescript'

import { packageRoot } from './folders.mjs'

/** The package examples import from. */
export const REACT_PACKAGE = '@pathableai/react'

/** An example file name: a kebab-case state name ending in `.jsx`. */
export const REACT_EXAMPLE_NAME = /^[a-z][a-z0-9]*(-[a-z0-9]+)*\.jsx$/u

/**
 * The all-official-folders rule: every official component folder (a fixture
 * folder whose page has `kind: static`) must have React examples. Written and
 * tested, but off until every official component has them.
 */
export const OFFICIAL_FOLDERS_NEED_EXAMPLES = false

/** Syntax kinds that exist only in TypeScript but parse in a `.jsx` file. */
const TYPESCRIPT_ONLY = [
  ['an `as` expression', ts.isAsExpression],
  ['a `satisfies` expression', ts.isSatisfiesExpression],
  ['a non-null assertion', ts.isNonNullExpression],
  ['a type assertion', ts.isTypeAssertionExpression],
]

const JSX_EXPRESSION = [
  ts.isJsxElement,
  ts.isJsxSelfClosingElement,
  ts.isJsxFragment,
]

function unwrap(expression) {
  let current = expression
  while (ts.isParenthesizedExpression(current)) current = current.expression
  return current
}

/**
 * The first line of a statement's source, shortened, to name it in an error.
 * `ts.SyntaxKind[kind]` is no use here: it names a variable declaration
 * `FirstStatement` and `debugger` `LastStatement`.
 */
function statementText(statement) {
  const line = statement.getText().split('\n')[0].trim()
  return line.length > 60 ? `${line.slice(0, 57)}...` : line
}

function importProblems(node) {
  const clause = node.importClause
  if (node.moduleSpecifier.text !== REACT_PACKAGE) {
    return [
      `imports from "${node.moduleSpecifier.text}"; import only from "${REACT_PACKAGE}"`,
    ]
  }
  if (node.attributes) return ['uses import attributes']
  if (!clause) return ['is a side-effect-only import; import named exports']
  if (clause.isTypeOnly) return ['is an `import type`; import values only']
  if (clause.name) return ['has a default import; use named imports']
  if (!clause.namedBindings || ts.isNamespaceImport(clause.namedBindings)) {
    return ['has a namespace import; use named imports']
  }
  return clause.namedBindings.elements
    .filter((element) => element.isTypeOnly)
    .map(
      (element) =>
        `has a \`type\` specifier "${element.name.text}"; import values only`,
    )
}

/**
 * Parses an example. Returns `{ errors, imports }`: the format problems
 * (without the file name) and the imported public names, `A` for `{ A as B }`.
 */
export function parseReactExample(source) {
  const { errors, imports } = analyseReactExample(source)
  return { errors, imports }
}

/**
 * The one parse the format rules and the parity check's compile step share.
 * Returns `{ errors, imports, file, statement }`: `file` is the TypeScript
 * SourceFile and `statement` the last JSX expression statement found
 * (undefined when there is none or the file does not parse). Use `statement`
 * only when `errors` is empty.
 */
export function analyseReactExample(source) {
  const file = ts.createSourceFile(
    'example.jsx',
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.JSX,
  )
  const errors = file.parseDiagnostics.map((diagnostic) => {
    const { line } = file.getLineAndCharacterOfPosition(diagnostic.start ?? 0)
    return `line ${line + 1}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')}`
  })
  if (errors.length > 0)
    return { errors, imports: [], file, statement: undefined }

  const imports = []
  let statement
  let expressions = 0
  let importsAllowed = true
  for (const node of file.statements) {
    if (ts.isEmptyStatement(node)) continue
    if (ts.isImportDeclaration(node)) {
      if (!importsAllowed)
        errors.push(
          'an import comes after the JSX expression; imports come first',
        )
      for (const problem of importProblems(node))
        errors.push(`the import ${problem}`)
      const bindings = node.importClause?.namedBindings
      if (bindings && ts.isNamedImports(bindings)) {
        for (const element of bindings.elements) {
          imports.push((element.propertyName ?? element.name).text)
        }
      }
    } else if (
      ts.isExpressionStatement(node) &&
      JSX_EXPRESSION.some((is) => is(unwrap(node.expression)))
    ) {
      statement = node
      importsAllowed = false
      expressions += 1
      if (expressions > 1)
        errors.push(
          'has more than one JSX expression; wrap several roots in a fragment',
        )
    } else {
      errors.push(
        `has \`${statementText(node)}\` where only imports and one JSX expression are allowed`,
      )
    }
  }
  if (expressions === 0) errors.push('has no JSX expression')

  const visit = (node) => {
    if (ts.isTypeNode(node)) {
      errors.push('uses TypeScript type syntax; examples are plain JSX')
    }
    for (const [label, is] of TYPESCRIPT_ONLY) {
      if (is(node)) errors.push(`uses ${label}; examples are plain JSX`)
    }
    ts.forEachChild(node, visit)
  }
  visit(file)
  return { errors: [...new Set(errors)], imports, file, statement }
}

/**
 * Errors for one example: its name, its format, its imports against the
 * public exports, and its matching HTML fixture. `htmlFiles` lists the
 * folder's `.html` files.
 */
export function checkReactExample(
  folder,
  file,
  source,
  htmlFiles,
  publicExports,
) {
  const where = `${folder}/${file}`
  if (!REACT_EXAMPLE_NAME.test(file)) {
    return [
      `${where}: a React example file name must be a kebab-case state name, such as no-actions.jsx`,
    ]
  }
  const errors = []
  if (!htmlFiles.includes(file.replace(/\.jsx$/u, '.html'))) {
    errors.push(
      `${where}: no matching ${file.replace(/\.jsx$/u, '.html')} fixture beside it`,
    )
  }
  const { errors: problems, imports } = parseReactExample(source)
  for (const problem of problems) errors.push(`${where}: ${problem}`)
  for (const name of new Set(imports)) {
    if (!publicExports.has(name)) {
      errors.push(
        `${where}: "${name}" is not a public export of ${REACT_PACKAGE}`,
      )
    }
  }
  return errors
}

/**
 * Self-adopting coverage: a folder with any React example needs one for every
 * HTML fixture; a folder with none is not checked.
 */
export function checkReactCoverage(folder, htmlFiles, exampleFiles) {
  if (exampleFiles.length === 0) return []
  const have = new Set(
    exampleFiles.map((file) => file.replace(/\.jsx$/u, '.html')),
  )
  return htmlFiles
    .filter((file) => !have.has(file))
    .map(
      (file) =>
        `${folder}/${file}: no ${file.replace(/\.html$/u, '.jsx')} React example; a folder with any React example needs one for every fixture`,
    )
}

/**
 * The all-official-folders rule: a folder whose page has `kind: static` and no
 * React example fails. A utility or token page, or a folder without a page, is
 * never an official component folder. Does nothing unless `enabled`.
 */
export function checkOfficialFolder(folder, page, exampleFiles, enabled) {
  if (!enabled || page?.data.kind !== 'static' || exampleFiles.length > 0)
    return []
  return [
    `${folder}/: an official component folder needs a React example for every fixture; it has none`,
  ]
}

/** The package's types entry, resolved as a consumer of the workspace would. */
export function resolveTypesEntry() {
  const { resolvedModule } = ts.resolveModuleName(
    REACT_PACKAGE,
    `${packageRoot}/package.json`,
    {
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      module: ts.ModuleKind.ESNext,
    },
    ts.sys,
  )
  return resolvedModule?.resolvedFileName
}

/**
 * The names of the value exports of `@pathableai/react`, read from its types
 * entry (`dist/index.d.ts`) with the TypeScript checker. Types are not public
 * values, so an example cannot import them. `entry` overrides the resolved
 * types entry (tests). Throws when the package is not built.
 */
export function readPublicExports(entry = resolveTypesEntry()) {
  if (!entry || !existsSync(entry)) {
    throw new Error(
      `React examples exist, but ${REACT_PACKAGE} has no built types entry to read its public exports from; run \`pnpm --filter @pathableai/react build\``,
    )
  }
  const program = ts.createProgram([entry], {
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ESNext,
    jsx: ts.JsxEmit.ReactJSX,
    skipLibCheck: true,
    noEmit: true,
  })
  const checker = program.getTypeChecker()
  const moduleSymbol = checker.getSymbolAtLocation(program.getSourceFile(entry))
  if (!moduleSymbol) {
    throw new Error(
      `${entry} exports nothing; run \`pnpm --filter @pathableai/react build\``,
    )
  }
  return new Set(
    checker
      .getExportsOfModule(moduleSymbol)
      .filter((symbol) => {
        const resolved =
          symbol.flags & ts.SymbolFlags.Alias
            ? checker.getAliasedSymbol(symbol)
            : symbol
        return (resolved.flags & ts.SymbolFlags.Value) !== 0
      })
      .map((symbol) => symbol.name),
  )
}

/**
 * React examples: `fixtures/<folder>/<state>.jsx`, the React counterpart of
 * the HTML fixture `<state>.html` beside it.
 *
 * An example is named imports from `@pathableai/react` followed by one JSX
 * expression (a fragment for several roots). This module parses the format
 * with the TypeScript compiler and checks it; it never renders an example.
 *
 * The check functions are pure: they take the example source and, when the
 * imports are to be checked, the set of public exports of `@pathableai/react`.
 * The data workspace has no access to that package, so it passes none and
 * the imported names are not checked; the harness reads the built package
 * (harness/react-examples.mjs).
 */

import ts from 'typescript'

/** The package examples import from. */
export const REACT_PACKAGE = '@pathableai/react'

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
 * Errors for one example: its format and its imports against the public
 * exports. The file name and the pairing with a fixture are the reader's rules
 * (`readFixtures`), not checked here.
 */
export function checkReactExample(folder, file, source, publicExports) {
  const where = `${folder}/${file}`
  const errors = []
  const { errors: problems, imports } = parseReactExample(source)
  for (const problem of problems) errors.push(`${where}: ${problem}`)
  for (const name of new Set(imports)) {
    if (publicExports && !publicExports.has(name)) {
      errors.push(
        `${where}: "${name}" is not a public export of ${REACT_PACKAGE}`,
      )
    }
  }
  return errors
}

/**
 * Self-adopting coverage: a folder with any React example needs one for every
 * HTML fixture; a folder with none is not checked. A fixture of a state in
 * `clientOnly` (the states its page declares that only the client part reaches
 * after hydration) needs none.
 */
export function checkReactCoverage(
  folder,
  htmlFiles,
  exampleFiles,
  clientOnly = [],
) {
  if (exampleFiles.length === 0) return []
  const have = new Set([
    ...exampleFiles.map((file) => file.replace(/\.jsx$/u, '.html')),
    ...clientOnly.map((state) => `${state}.html`),
  ])
  return htmlFiles
    .filter((file) => !have.has(file))
    .map(
      (file) =>
        `${folder}/${file}: no ${file.replace(/\.html$/u, '.jsx')} React example; a folder with any React example needs one for every fixture`,
    )
}

/**
 * The declared client-only states: each names a fixture of the folder, and has
 * no React example, since no server render reaches it.
 */
export function checkClientOnly(folder, htmlFiles, exampleFiles, clientOnly) {
  return clientOnly.flatMap((state) => [
    ...(htmlFiles.includes(`${state}.html`)
      ? []
      : [
          `${folder}/: react.client-only names "${state}", but there is no ${state}.html fixture`,
        ]),
    ...(exampleFiles.includes(`${state}.jsx`)
      ? [
          `${folder}/${state}.jsx: react.client-only names "${state}", which only the client part reaches, so it has no React example`,
        ]
      : []),
  ])
}

/**
 * The all-official-folders rule: an official folder (`official` is true when
 * its page is static and public in styles and has a public React
 * implementation; false for any other page or a folder without a page) with no
 * React example fails. A utility or token page, or a folder without a page, is
 * never an official component folder.
 */
export function checkOfficialFolder(folder, official, exampleFiles) {
  if (!official || exampleFiles.length > 0) return []
  return [
    `${folder}/: an official component folder needs a React example for every fixture; it has none`,
  ]
}

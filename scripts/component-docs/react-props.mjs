/**
 * The props check: compares what a covered component page declares about the
 * React side of a component (`react` front matter: the export and its props,
 * and each variant value's `react: { prop, value }` binding) with the built
 * type declarations of `@pathableai/react`.
 *
 *   checkReactProps({ pages, coverage, entry })
 *
 * `pages` are the source pages ({ slug, file, data }), `coverage` is the map
 * coverageOf() returns, `entry` overrides the built types entry (tests) and
 * `folder` is the package folder that resolves `@pathableai/react` (default:
 * the current folder).
 * A page is checked when it is covered and declares `react`. With no such
 * page the function returns without reading the types entry at all.
 *
 * The export must be a value export with a call signature; its props type is
 * the type of the first parameter. The public props are the properties of
 * every union constituent of that type that are declared in the package's
 * own built declarations (the directory of the types entry, so attributes
 * inherited from `@types/react` are not public) and whose non-nullable type
 * is not `never` (`children?: never` is not a prop). Each export in
 * `react.additional-exports` is checked the same way, with no variant
 * bindings. The check fails on:
 *   - a declared prop, or a variant's React prop, that is not public;
 *   - a public prop that is neither declared nor a variant's React prop;
 *   - a variant's React prop whose type has a non-literal constituent;
 *   - a bound value the prop's type does not export, and an exported value
 *     that no variant value binds.
 * It throws ComponentDocsError listing every problem, each prefixed with
 * `components/<file>: `.
 */

import { existsSync } from 'node:fs'
import { dirname, join, resolve, sep } from 'node:path'
import process from 'node:process'

import ts from 'typescript'

import { REACT_PACKAGE } from '@pathableai/fixtures'
import { ComponentDocsError, isPublicIn } from '@pathableai/component-pages'

/**
 * The types entry of `@pathableai/react` as the package folder `folder`
 * resolves it (by dependency or, in the package itself, by self-reference).
 */
export function resolveTypesEntry(folder) {
  const { resolvedModule } = ts.resolveModuleName(
    REACT_PACKAGE,
    join(folder, 'package.json'),
    {
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      module: ts.ModuleKind.ESNext,
    },
    ts.sys,
  )
  return resolvedModule?.resolvedFileName
}

const list = (value) => (Array.isArray(value) ? value : [])

/**
 * The declared React side of an export: its name, props and bindings. Variant
 * bindings belong to the page's main export only.
 */
function declarationOf(page, declared, withBindings) {
  const props = list(declared.props).map((prop) => prop?.name)
  const bindings = new Map()
  for (const axis of withBindings ? list(page.data.variants) : []) {
    for (const entry of list(axis?.values)) {
      const { prop, value } = entry?.react ?? {}
      if (typeof prop !== 'string' || typeof value !== 'string') continue
      if (!bindings.has(prop)) bindings.set(prop, new Set())
      bindings.get(prop).add(value)
    }
  }
  return { exportName: declared.export, props, bindings }
}

/**
 * The literal values of a prop's non-nullable type, and whether any
 * constituent is not a literal.
 */
function literalValues(checker, type) {
  const values = new Set()
  let nonLiteral = false
  const visit = (member) => {
    if (member.isUnion()) {
      member.types.forEach(visit)
    } else if (member.flags & ts.TypeFlags.Never) {
      // `never` adds no value.
    } else if (member.isStringLiteral() || member.isNumberLiteral()) {
      values.add(String(member.value))
    } else if (member.flags & ts.TypeFlags.BooleanLiteral) {
      values.add(checker.typeToString(member))
    } else {
      nonLiteral = true
    }
  }
  visit(checker.getNonNullableType(type))
  return { values, nonLiteral }
}

/**
 * The public props of a props type: name to { values, nonLiteral }. See the
 * header for what makes a property public.
 */
function publicProps(checker, propsType, dir, sourceFile) {
  const found = new Map()
  const constituents = propsType.isUnion() ? propsType.types : [propsType]
  for (const constituent of constituents) {
    for (const property of checker.getPropertiesOfType(constituent)) {
      const own = (property.declarations ?? []).some((declaration) =>
        resolve(declaration.getSourceFile().fileName).startsWith(dir + sep),
      )
      if (!own) continue
      const type = checker.getTypeOfSymbolAtLocation(
        property,
        property.declarations?.[0] ?? sourceFile,
      )
      const nonNullable = checker.getNonNullableType(type)
      if (nonNullable.flags & ts.TypeFlags.Never) continue
      const entry = found.get(property.name) ?? {
        values: new Set(),
        nonLiteral: false,
      }
      const { values, nonLiteral } = literalValues(checker, type)
      for (const value of values) entry.values.add(value)
      entry.nonLiteral ||= nonLiteral
      found.set(property.name, entry)
    }
  }
  return found
}

/** The props type of an export, or `{ problem }` saying why there is none. */
function propsTypeOf(checker, moduleSymbol, sourceFile, exportName) {
  const symbol = checker
    .getExportsOfModule(moduleSymbol)
    .find((candidate) => candidate.name === exportName)
  const resolved =
    symbol && symbol.flags & ts.SymbolFlags.Alias
      ? checker.getAliasedSymbol(symbol)
      : symbol
  if (!resolved || !(resolved.flags & ts.SymbolFlags.Value)) {
    return {
      problem: `declares export \`${exportName}\`, which ${REACT_PACKAGE} does not export as a value`,
    }
  }
  const signature = checker
    .getTypeOfSymbolAtLocation(resolved, sourceFile)
    .getCallSignatures()[0]
  const parameter = signature?.getParameters()[0]
  if (!parameter) {
    return {
      problem: `declares export \`${exportName}\`, which has no call signature with a props parameter`,
    }
  }
  return {
    type: checker.getTypeOfSymbolAtLocation(
      parameter,
      parameter.valueDeclaration ?? sourceFile,
    ),
  }
}

function checkExport(
  page,
  declared,
  withBindings,
  program,
  checker,
  moduleSymbol,
  entry,
  label = 'react',
) {
  const { exportName, props, bindings } = declarationOf(
    page,
    declared,
    withBindings,
  )
  const sourceFile = program.getSourceFile(entry)
  const where = `components/${page.file}: `
  const result = propsTypeOf(checker, moduleSymbol, sourceFile, exportName)
  if (result.problem) return [`${where}${result.problem}`]

  const exported = publicProps(
    checker,
    result.type,
    dirname(resolve(entry)),
    sourceFile,
  )
  const problems = []
  for (const name of new Set([...props, ...bindings.keys()])) {
    if (!exported.has(name)) {
      problems.push(
        `${where}declares prop \`${name}\`, which \`${exportName}\` does not export`,
      )
    }
  }
  for (const name of exported.keys()) {
    if (!props.includes(name) && !bindings.has(name)) {
      problems.push(
        `${where}\`${exportName}\` exports prop \`${name}\`, which the page does not declare: ${
          withBindings
            ? 'add it to react.props, or bind it to a variant value'
            : `add it to the props of ${label}`
        }`,
      )
    }
  }
  for (const [name, bound] of bindings) {
    const prop = exported.get(name)
    if (!prop) continue
    if (prop.nonLiteral) {
      problems.push(
        `${where}prop \`${name}\` of \`${exportName}\` is not a union of literal values, so the page cannot bind its values`,
      )
    }
    for (const value of bound) {
      if (!prop.values.has(value)) {
        problems.push(
          `${where}binds \`${name}\` to "${value}", which \`${exportName}\` does not export`,
        )
      }
    }
    for (const value of prop.values) {
      if (!bound.has(value)) {
        problems.push(
          `${where}\`${exportName}\` exports \`${name}\` value "${value}", which no variant value binds`,
        )
      }
    }
  }
  return problems
}

/** Checks the main export of a page and each of its additional exports. */
function checkPage(page, program, checker, moduleSymbol, entry) {
  return [
    checkExport(
      page,
      page.data.react,
      true,
      program,
      checker,
      moduleSymbol,
      entry,
    ),
    ...list(page.data.react['additional-exports']).map((extra, index) =>
      checkExport(
        page,
        extra ?? {},
        false,
        program,
        checker,
        moduleSymbol,
        entry,
        `react.additional-exports[${index}]`,
      ),
    ),
  ].flat()
}

/** Throws ComponentDocsError when a covered page and the built types differ. */
export function checkReactProps({
  pages,
  coverage,
  entry,
  folder = process.cwd(),
}) {
  const covered = pages.filter(
    (page) =>
      isPublicIn(page, 'react') &&
      page.data.react !== undefined &&
      coverage.has(page.slug),
  )
  if (covered.length === 0) return

  const typesEntry = entry ?? resolveTypesEntry(folder)
  if (!typesEntry || !existsSync(typesEntry)) {
    throw new Error(
      `React pages declare props, but ${REACT_PACKAGE} has no built types entry to compare them with; run \`pnpm --filter @pathableai/react build\``,
    )
  }
  const program = ts.createProgram([typesEntry], {
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ESNext,
    jsx: ts.JsxEmit.ReactJSX,
    skipLibCheck: true,
    strict: true,
    noEmit: true,
  })
  const checker = program.getTypeChecker()
  const moduleSymbol = checker.getSymbolAtLocation(
    program.getSourceFile(typesEntry),
  )
  if (!moduleSymbol) {
    throw new Error(`${typesEntry} exports nothing`)
  }
  const problems = covered.flatMap((page) =>
    checkPage(page, program, checker, moduleSymbol, typesEntry),
  )
  if (problems.length > 0) throw new ComponentDocsError(problems)
}

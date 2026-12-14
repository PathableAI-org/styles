/**
 * React examples in the harness: the public exports of `@pathableai/react`
 * that an example may import. The example format, pairing, coverage and
 * official-folder rules are the data workspace's (`@pathableai/fixtures`).
 */

import { existsSync } from 'node:fs'

import { REACT_PACKAGE } from '@pathableai/fixtures'
import ts from 'typescript'

import { packageRoot } from './fixtures-root.mjs'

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

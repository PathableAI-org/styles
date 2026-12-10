#!/usr/bin/env node
/**
 * Generates the React component inventory in packages/react/README.md, and
 * checks that the committed inventory is current.
 *
 *   node scripts/react-inventory.mjs           write the README
 *   node scripts/react-inventory.mjs --check   exit 1 when it is stale
 *
 * The inventory is read statically from the TypeScript source of
 * packages/react/src and from the front matter of components/*.md. It lists
 * each public component (a PascalCase value export of src/index.ts; one
 * defined outside src/components/ has no component page) and each internal
 * component part (a PascalCase value export of a src/internal/ module reached
 * from a public component, or one that no public component reaches but whose
 * module imports @pathableai/styles CSS, listed as not yet used by a public
 * component; a part built ahead of its component), with the
 * component pages and fixture folders it realises (more than one when pages
 * are realised through its props, slugs sorted) or the public components that
 * use it, and the @pathableai/styles CSS files its own module imports. The
 * table sits between the react-inventory markers; the rest of the README is
 * hand-written. Discovery errors exit 1 in both modes.
 */
import {
  existsSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import prettier from 'prettier'
import ts from 'typescript'

import { readPages } from '@pathableai/component-pages'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export const START_MARKER = '<!-- react-inventory:start -->'
export const END_MARKER = '<!-- react-inventory:end -->'
const README = 'packages/react/README.md'
const STALE_MESSAGE = `${README}: the React component inventory is stale; run pnpm inventory:react`
const STYLES_PREFIX = '@pathableai/styles/'

const sourceFiles = new Map()
const read = (file) => {
  if (!sourceFiles.has(file)) {
    sourceFiles.set(
      file,
      ts.createSourceFile(
        file,
        readFileSync(file, 'utf8'),
        ts.ScriptTarget.Latest,
        true,
        file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
      ),
    )
  }
  return sourceFiles.get(file)
}

/** Resolves a relative specifier to a TypeScript file, or undefined. */
const resolveModule = (from, specifier) => {
  if (!specifier.startsWith('.')) return undefined
  const base = resolve(dirname(from), specifier.replace(/\.js$/, ''))
  return [`${base}.ts`, `${base}.tsx`, join(base, 'index.ts')].find((file) =>
    existsSync(file),
  )
}

const hasModifier = (node, kind) =>
  ts.getModifiers(node)?.some((modifier) => modifier.kind === kind) ?? false

/** Names of the value (non type-only) exports a module declares itself. */
const ownValueExports = (file) => {
  const names = []
  for (const node of read(file).statements) {
    if (ts.isExportDeclaration(node)) {
      if (node.isTypeOnly || node.moduleSpecifier || !node.exportClause) {
        continue
      }
      for (const element of node.exportClause.elements) {
        if (!element.isTypeOnly) names.push(element.name.text)
      }
    } else if (hasModifier(node, ts.SyntaxKind.ExportKeyword)) {
      if (ts.isVariableStatement(node)) {
        for (const declaration of node.declarationList.declarations) {
          if (ts.isIdentifier(declaration.name)) {
            names.push(declaration.name.text)
          }
        }
      } else if (
        (ts.isFunctionDeclaration(node) || ts.isClassDeclaration(node)) &&
        node.name
      ) {
        names.push(node.name.text)
      }
    }
  }
  return names
}

/** Follows `export { Name } from` re-exports to the module defining Name. */
const definingModule = (file, name) => {
  for (const node of read(file).statements) {
    if (
      ts.isExportDeclaration(node) &&
      !node.isTypeOnly &&
      node.moduleSpecifier &&
      node.exportClause &&
      ts.isNamedExports(node.exportClause)
    ) {
      const element = node.exportClause.elements.find(
        (candidate) => !candidate.isTypeOnly && candidate.name.text === name,
      )
      if (!element) continue
      const target = resolveModule(file, node.moduleSpecifier.text)
      return target
        ? definingModule(target, (element.propertyName ?? element.name).text)
        : undefined
    }
  }
  return file
}

/** Relative modules a module imports or re-exports, type-only ones excluded. */
const relativeDependencies = (file) => {
  const dependencies = []
  for (const node of read(file).statements) {
    const specifier =
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier
        ? node.moduleSpecifier.text
        : undefined
    const typeOnly = ts.isImportDeclaration(node)
      ? node.importClause?.isTypeOnly
      : node.isTypeOnly
    if (specifier === undefined || typeOnly) continue
    const target = resolveModule(file, specifier)
    if (target) dependencies.push(target)
  }
  return dependencies
}

/** Styles CSS files a module imports for their side effects, sorted. */
const cssImports = (file) =>
  read(file)
    .statements.filter(
      (node) =>
        ts.isImportDeclaration(node) &&
        !node.importClause &&
        node.moduleSpecifier.text.startsWith(STYLES_PREFIX) &&
        node.moduleSpecifier.text.endsWith('.css'),
    )
    .map((node) => node.moduleSpecifier.text.slice(STYLES_PREFIX.length))
    .sort()

const reachable = (start) => {
  const seen = new Set()
  const visit = (file) => {
    if (seen.has(file)) return
    seen.add(file)
    relativeDependencies(file).forEach(visit)
  }
  visit(start)
  return seen
}

/**
 * Component pages by declared React export: Map(name -> sorted slugs). More
 * than one page may declare an export, when a page is realised through the
 * props of another page's component.
 */
const pageExports = async (root) => {
  const exportsBySlug = new Map()
  // This repository's pages are read through the reader, with no path into
  // the workspace; a root other than this repository (the tests' scratch
  // copies) is read from its own components/pages folder.
  let pages
  if (resolve(root) === repoRoot) pages = readPages()
  else {
    const dir = join(root, 'components', 'pages')
    if (!existsSync(dir)) return exportsBySlug
    pages = readPages(dir)
  }
  for (const { slug, data } of pages) {
    const additional = Array.isArray(data.react?.['additional-exports'])
      ? data.react['additional-exports'].map((entry) => entry?.export)
      : []
    for (const name of [data.react?.export, ...additional]) {
      if (typeof name !== 'string') continue
      const slugs = exportsBySlug.get(name) ?? []
      if (!slugs.includes(slug)) slugs.push(slug)
      exportsBySlug.set(name, slugs.sort())
    }
  }
  return exportsBySlug
}

/**
 * Reads the inventory of a repository.
 *
 * @param {string} root Repository root directory.
 * @returns {Promise<{ rows: object[], errors: string[] }>}
 */
export const collectInventory = async (root) => {
  sourceFiles.clear()
  const errors = []
  const src = join(root, 'packages/react/src')
  const componentsDir = `${join(src, 'components')}/`
  const internalDir = `${join(src, 'internal')}/`
  const index = join(src, 'index.ts')
  const pages = await pageExports(root)

  const publics = []
  for (const name of ownValueExports(index).concat(reExports(index))) {
    const file = definingModule(index, name)
    if (file && /^[A-Z][A-Za-z0-9]*$/.test(name)) publics.push({ name, file })
  }

  const rows = []
  const parts = new Map()
  for (const { name, file } of publics) {
    const slugs = pages.get(name)
    if (slugs) {
      rows.push({
        name,
        visibility: 'public',
        realises: slugs
          .map(
            (slug) =>
              `page \`components/pages/${slug}.md\`, fixtures \`fixtures/${slug}/\``,
          )
          .join('; '),
        css: cssImports(file),
      })
    } else if (file.startsWith(componentsDir)) {
      errors.push(
        `Public component ${name} has no component page declaring the React export ${name} (react.export or react.additional-exports).`,
      )
    }
    if (!slugs && !file.startsWith(componentsDir)) {
      rows.push({
        name,
        visibility: 'public',
        realises: 'no component page',
        css: cssImports(file),
      })
    }
    for (const dependency of reachable(file)) {
      if (!dependency.startsWith(internalDir)) continue
      for (const part of ownValueExports(dependency)) {
        if (!/^[A-Z][A-Za-z0-9]*$/.test(part)) continue
        const key = `${dependency}#${part}`
        const entry = parts.get(key) ?? {
          name: part,
          css: cssImports(dependency),
          usedBy: new Set(),
        }
        entry.usedBy.add(name)
        parts.set(key, entry)
      }
    }
  }
  const reached = new Set([...parts.keys()].map((key) => key.split('#')[0]))
  for (const file of internalModules(internalDir)) {
    const css = cssImports(file)
    if (reached.has(file) || css.length === 0) continue
    for (const part of ownValueExports(file)) {
      if (!/^[A-Z][A-Za-z0-9]*$/.test(part)) continue
      rows.push({
        name: part,
        visibility: 'internal',
        realises: 'not yet used by a public component',
        css,
      })
    }
  }
  for (const part of parts.values()) {
    rows.push({
      name: part.name,
      visibility: 'internal',
      realises: `used by ${[...part.usedBy]
        .sort()
        .map((user) => `\`${user}\``)
        .join(', ')}`,
      css: part.css,
    })
  }
  const order = (row) => `${row.visibility === 'public' ? 0 : 1}${row.name}`
  rows.sort((a, b) => order(a).localeCompare(order(b)))
  return { rows, errors }
}

/** Every TypeScript module under a directory, recursively. */
function internalModules(dir) {
  if (!existsSync(dir)) return []
  return readdirSync(dir, { recursive: true })
    .map((entry) => join(dir, entry))
    .filter((file) => /\.tsx?$/.test(file) && !/\.(test|d)\.tsx?$/.test(file))
    .filter((file) => statSync(file).isFile() && !file.includes('__tests__'))
    .sort()
}

/** Names `index.ts` exports through `export { Name } from` (value only). */
function reExports(file) {
  return read(file)
    .statements.filter(
      (node) =>
        ts.isExportDeclaration(node) &&
        !node.isTypeOnly &&
        node.moduleSpecifier &&
        node.exportClause &&
        ts.isNamedExports(node.exportClause),
    )
    .flatMap((node) =>
      node.exportClause.elements
        .filter((element) => !element.isTypeOnly)
        .map((element) => element.name.text),
    )
}

/** Renders the inventory rows as a Markdown table. */
export const renderTable = (rows) =>
  [
    '| Component | Visibility | Realises or used by | CSS it imports |',
    '| --- | --- | --- | --- |',
    ...rows.map(
      (row) =>
        `| \`${row.name}\` | ${row.visibility} | ${row.realises} | ${
          row.css.length
            ? row.css.map((css) => `\`${css}\``).join(', ')
            : 'none'
        } |`,
    ),
  ].join('\n')

/**
 * Builds the README text with a current inventory.
 *
 * @param {string} root Repository root directory.
 * @returns {Promise<{ text: string, current: string, errors: string[] }>}
 */
export const generateReadme = async (root) => {
  const file = join(root, README)
  const current = readFileSync(file, 'utf8')
  const { rows, errors } = await collectInventory(root)
  const start = current.indexOf(START_MARKER)
  const end = current.indexOf(END_MARKER)
  if (start === -1 || end < start) {
    return {
      text: current,
      current,
      errors: [
        ...errors,
        `${README}: the react-inventory markers are missing.`,
      ],
    }
  }
  const merged = `${current.slice(0, start + START_MARKER.length)}\n\n${renderTable(rows)}\n\n${current.slice(end)}`
  const options = (await prettier.resolveConfig(file)) ?? {}
  const text = await prettier.format(merged, { ...options, filepath: file })
  return { text, current, errors }
}

/**
 * Writes or checks the inventory.
 *
 * @param {string} root Repository root directory.
 * @param {{ check?: boolean }} [options]
 * @returns {Promise<{ ok: boolean, messages: string[] }>}
 */
export const run = async (root, { check = false } = {}) => {
  const { text, current, errors } = await generateReadme(root)
  if (errors.length) return { ok: false, messages: errors }
  if (check) {
    return text === current
      ? { ok: true, messages: ['The React component inventory is current.'] }
      : { ok: false, messages: [STALE_MESSAGE] }
  }
  if (text !== current) writeFileSync(join(root, README), text)
  return { ok: true, messages: [`${README}: inventory written.`] }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = repoRoot
  const { ok, messages } = await run(root, {
    check: process.argv.includes('--check'),
  })
  for (const message of messages) (ok ? console.log : console.error)(message)
  process.exitCode = ok ? 0 : 1
}

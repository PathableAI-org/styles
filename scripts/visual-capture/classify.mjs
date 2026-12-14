/**
 * Decide, from the paths a diff changes, whether it can change the compiled
 * styles or the fixture markup the visual capture renders, and so needs a
 * visual review. Pure functions only; the caller passes in file text. This
 * module is the single owner of the rule.
 *
 * A path is `render` (it can change what is captured), `none` (it cannot) or
 * `inspect` (the styles manifest or the lockfile, where the content decides).
 * A path outside the render list is `none`.
 */

import { isDeepStrictEqual } from 'node:util'
import { posix } from 'node:path'
import { parseAllDocuments } from 'yaml'

const STYLES_MANIFEST = 'packages/styles/package.json'
const LOCKFILE = 'pnpm-lock.yaml'
const NOT_FIXTURE_FOLDERS = new Set(['checks', 'scripts', 'node_modules'])
const OUTSIDE = 'Cannot change compiled styles or fixture markup.'

/**
 * Paths that cannot change what is captured even where a render rule would
 * otherwise cover them, each with the reason it gives. Checked in order.
 */
export const EXCLUSIONS = [
  {
    reason: 'A component page; it never triggers a capture.',
    match: /^components\/(?:pages\/)?[^/]+\.md$/,
  },
  { reason: 'Prose, not part of the build.', match: /\.md$/ },
  {
    reason: 'A test or lint script, not part of the build.',
    match: /^packages\/styles\/scripts\/(?:[^/]*\.test\.mjs|lint-tokens\.mjs)$/,
  },
  {
    reason: 'A generated component page, not an input of the compiled styles.',
    match: /^packages\/styles\/components\//,
  },
  { reason: 'A styles test.', match: /^packages\/styles\/test\// },
  {
    reason: 'Fixture reading and checking tooling, not fixture markup.',
    match: /^fixtures\/(?:checks\/|scripts\/|index[^/]*\.mjs$)/,
  },
  {
    reason: 'Fixture harness tooling, not fixture markup.',
    match: /^harness\//,
  },
  {
    reason: 'Component page tooling; it never triggers a capture.',
    match: /^scripts\/component-docs\//,
  },
  { reason: 'The Storybook, which is not captured.', match: /^apps\// },
  {
    reason: 'The React package, which is not captured.',
    match: /^packages\/react\//,
  },
  {
    reason: 'Storybook contracts, which are not captured.',
    match: /^packages\/storybook-contracts\//,
  },
]

/** Render rules for a path that no exclusion covers: `[match, reason]`. */
const RENDER_RULES = [
  [/^packages\/styles\/src\//, 'Styles source.'],
  [/^packages\/styles\/(?:fonts|img)\//, 'A font or image the styles ship.'],
  [/^packages\/styles\/scripts\//, 'A script of the styles build.'],
]

/**
 * Dev dependencies that can change the compiled styles; a trailing `*`
 * matches a scope or prefix.
 */
export const RENDER_DEV_DEPS = [
  'sass',
  '@uswds/uswds',
  '@fontsource/*',
  'postcss',
  'postcss-selector-parser',
]

/** Manifest scripts that run in the build; `pre` and `post` hooks count too. */
const BUILD_SCRIPTS = ['build', 'prebuild', 'postbuild']

/** Whether a package name is a render dev dependency. */
export function isRenderDevDep(name) {
  return RENDER_DEV_DEPS.some((pattern) =>
    pattern.endsWith('*')
      ? name.startsWith(pattern.slice(0, -1))
      : name === pattern,
  )
}

/** Whether a path is a fixture HTML file in a component folder. */
export function isFixtureHtml(path) {
  const match = /^fixtures\/([^/]+)\/[^/]+\.html$/.exec(path)
  return (
    match !== null &&
    !NOT_FIXTURE_FOLDERS.has(match[1]) &&
    !match[1].startsWith('.')
  )
}

/**
 * Classify one repository path.
 * Returns `{ kind: 'render' | 'none' | 'inspect', reason }`.
 */
export function classifyPath(path) {
  if (path === STYLES_MANIFEST || path === LOCKFILE) {
    return { kind: 'inspect', reason: 'Its content decides.' }
  }
  const exclusion = EXCLUSIONS.find(({ match }) => match.test(path))
  if (exclusion) return { kind: 'none', reason: exclusion.reason }
  const rule = RENDER_RULES.find(([match]) => match.test(path))
  if (rule) return { kind: 'render', reason: rule[1] }
  if (isFixtureHtml(path)) {
    return { kind: 'render', reason: 'Fixture markup.' }
  }
  return { kind: 'none', reason: OUTSIDE }
}

const render = (reason, fields) => ({
  kind: 'render',
  reason,
  ...(fields && { fields }),
})

/**
 * Resolve the styles manifest to render or none from its base and head text
 * (`null` when the file is missing at that side). A render result carries
 * `fields`, every changed render-relevant field (`dependencies`,
 * `peerDependencies`, `devDependencies:<name>`, `scripts:<name>`); it is empty
 * when the manifest was added, deleted or does not parse.
 */
export function classifyManifest(baseText, headText) {
  if (baseText === null || headText === null) {
    return render('The manifest was added or deleted.', [])
  }
  let base
  let head
  try {
    base = JSON.parse(baseText)
    head = JSON.parse(headText)
  } catch {
    return render('The manifest does not parse.', [])
  }
  const changes = []
  for (const field of ['dependencies', 'peerDependencies']) {
    if (!isDeepStrictEqual(base[field], head[field])) {
      changes.push({ field, reason: `"${field}" changed.` })
    }
  }
  const baseDev = base.devDependencies ?? {}
  const headDev = head.devDependencies ?? {}
  for (const name of new Set([
    ...Object.keys(baseDev),
    ...Object.keys(headDev),
  ])) {
    if (isRenderDevDep(name) && baseDev[name] !== headDev[name]) {
      changes.push({
        field: `devDependencies:${name}`,
        reason: `devDependency ${name} changed.`,
      })
    }
  }
  const baseScripts = base.scripts ?? {}
  const headScripts = head.scripts ?? {}
  for (const name of BUILD_SCRIPTS) {
    if (baseScripts[name] !== headScripts[name]) {
      changes.push({
        field: `scripts:${name}`,
        reason: `Script "${name}" changed.`,
      })
    }
  }
  if (changes.length > 0) {
    return render(
      changes[0].reason,
      changes.map(({ field }) => field),
    )
  }
  return {
    kind: 'none',
    reason: 'No dependency or build script change.',
  }
}

/** Whether two sets hold the same members. */
function sameSet(a, b) {
  return a.size === b.size && [...a].every((key) => b.has(key))
}

/**
 * What the styles importer resolves to in a lockfile: the `name@version`
 * nodes and the edges between them, one string per importer binding
 * (`<importerPath>><name>@<version>`) and per snapshot dependency
 * (`<parentKey>><childName>@<childVersion>`). `link:` entries are followed.
 */
function closure(importers, snapshots, root) {
  const found = new Set()
  const edges = new Set()
  const importersSeen = new Set()

  const visitSnapshot = (name, version) => {
    const key = `${name}@${version}`
    if (found.has(key)) return
    found.add(key)
    const snapshot = snapshots[key]
    if (!snapshot) return
    const next = { ...snapshot.dependencies, ...snapshot.optionalDependencies }
    for (const [child, childVersion] of Object.entries(next)) {
      edges.add(`${key}>${child}@${childVersion}`)
      visitSnapshot(child, String(childVersion))
    }
  }

  const visitImporter = (importerPath) => {
    if (importersSeen.has(importerPath)) return
    importersSeen.add(importerPath)
    const importer = importers[importerPath]
    if (!importer || typeof importer !== 'object') {
      throw new Error(`missing importer ${importerPath}`)
    }
    const deps = [
      ...Object.entries(importer.dependencies ?? {}),
      ...Object.entries(importer.optionalDependencies ?? {}),
      ...Object.entries(importer.devDependencies ?? {}).filter(([name]) =>
        isRenderDevDep(name),
      ),
    ]
    for (const [name, entry] of deps) {
      const version = String(entry?.version ?? entry)
      if (version.startsWith('link:')) {
        visitImporter(
          posix.normalize(posix.join(importerPath, version.slice(5))),
        )
      } else {
        edges.add(`${importerPath}>${name}@${version}`)
        visitSnapshot(name, version)
      }
    }
  }

  visitImporter(root)
  return { nodes: found, edges }
}

/** Parse a lockfile's second document into `{ importers, snapshots }`. */
function parseLockfile(text) {
  const documents = parseAllDocuments(text)
  if (documents.length < 2 || documents.some((doc) => doc.errors.length > 0)) {
    throw new Error('the lockfile does not parse as two documents')
  }
  const body = documents[1].toJS()
  if (!body?.importers) throw new Error('the lockfile has no importers')
  return { importers: body.importers, snapshots: body.snapshots ?? {} }
}

/**
 * Resolve the lockfile to render or none: render when the resolved closure of
 * the styles importer changed. Anything unparseable or missing is render.
 */
export function classifyLockfile(baseText, headText) {
  try {
    if (baseText === null || headText === null) throw new Error('missing')
    const base = parseLockfile(baseText)
    const head = parseLockfile(headText)
    const before = closure(base.importers, base.snapshots, 'packages/styles')
    const after = closure(head.importers, head.snapshots, 'packages/styles')
    if (
      sameSet(before.nodes, after.nodes) &&
      sameSet(before.edges, after.edges)
    ) {
      return { kind: 'none', reason: 'No render dependency closure changed.' }
    }
    return render('The resolved dependencies of the styles package changed.')
  } catch {
    return render('The lockfile could not be compared.')
  }
}

/**
 * Classify a diff.
 *
 * - `changes`: `[{ status, path }]` from `git diff --name-status`
 * - `readFile(side, path)`: the file's text at `'base'` or `'head'`, or `null`
 *
 * Returns `{ required, paths: [{ path, status, render, reason, fields? }] }`.
 */
export function classifyChanges({ changes, readFile }) {
  const paths = changes.map(({ status, path }) => {
    let result = classifyPath(path)
    if (result.kind === 'inspect') {
      const base = readFile('base', path)
      const head = readFile('head', path)
      result =
        path === LOCKFILE
          ? classifyLockfile(base, head)
          : classifyManifest(base, head)
    }
    return {
      path,
      status,
      render: result.kind === 'render',
      ...(result.fields && { fields: result.fields }),
      reason: result.reason,
    }
  })
  return { required: paths.some((entry) => entry.render), paths }
}

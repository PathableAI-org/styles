/**
 * The compared outputs of the visual capture: the built styles files whose
 * identity between two revisions decides whether anything can render
 * differently, and how a change in them narrows the fixtures to capture. Pure
 * helpers.
 */

/** Output directories, relative to a worktree, the capture hashes. */
export const COMPARED_DIRS: ReadonlyArray<string> = [
  'packages/styles/dist',
  'packages/styles/fonts',
  'packages/styles/img',
]

const SAMPLE_LIMIT = 10
const DIST_CSS = 'packages/styles/dist/css/'
const MANIFEST = `${DIST_CSS}manifest.json`
const BUNDLES = new Set([
  'packages/styles/dist/styles.css',
  'packages/styles/dist/components.css',
  'packages/styles/dist/utilities.css',
])
const SHARED_MODULES = new Set(['base'])

/** Whether a compared file is hashed; source maps never affect rendering. */
export function isHashed(path: string): boolean {
  return !path.endsWith('.map')
}

/**
 * Compare two `Map<relativePath, sha256>` trees. The path arrays are capped
 * to a short sample; `total` holds the full counts and `all` the full sorted
 * lists.
 */
export function compareTrees(
  baseMap: ReadonlyMap<string, string>,
  headMap: ReadonlyMap<string, string>,
) {
  const added = [...headMap.keys()].filter((path) => !baseMap.has(path)).sort()
  const removed = [...baseMap.keys()]
    .filter((path) => !headMap.has(path))
    .sort()
  const changed = [...baseMap.keys()]
    .filter(
      (path) => headMap.has(path) && headMap.get(path) !== baseMap.get(path),
    )
    .sort()
  return {
    same: added.length + removed.length + changed.length === 0,
    added: added.slice(0, SAMPLE_LIMIT),
    removed: removed.slice(0, SAMPLE_LIMIT),
    changed: changed.slice(0, SAMPLE_LIMIT),
    total: {
      added: added.length,
      removed: removed.length,
      changed: changed.length,
    },
    all: { added, removed, changed },
  }
}

/**
 * Sort every changed, added or removed compared path into what it narrows:
 * `moduleFiles` (the `dist/css/<file>.css` of every module but `base`: the
 * component modules and `utilities`), `manifestChanged`, and `everyFixture`,
 * a reason when a path that names no class changed (or `null`).
 */
export function classifyOutputChanges(paths: ReadonlyArray<string>) {
  const moduleFiles: Array<string> = []
  let manifestChanged = false
  let first: string | null = null
  const bundles: Array<string> = []
  for (const path of paths) {
    const match = /^packages\/styles\/dist\/css\/([^/]+)\.css$/.exec(path)
    if (path === MANIFEST) manifestChanged = true
    else if (match && !SHARED_MODULES.has(match[1]!)) moduleFiles.push(path)
    else if (BUNDLES.has(path)) bundles.push(path)
    else first ??= path
  }
  let everyFixture: string | null = null
  if (first !== null) {
    everyFixture = `Compiled output that names no component class changed (${first}).`
  } else if (moduleFiles.length === 0 && bundles.length > 0) {
    everyFixture = 'The bundle changed with no module change.'
  }
  return { moduleFiles, manifestChanged, everyFixture }
}

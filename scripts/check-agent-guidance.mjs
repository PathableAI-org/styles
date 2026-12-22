/**
 * Checks the guidance in the packed @pathableai/react and @pathableai/styles
 * tarballs.
 *
 *   node scripts/check-agent-guidance.mjs
 *
 * Both packages must already be built (`pnpm --filter @pathableai/styles build`
 * then `pnpm --filter @pathableai/react build`). The check packs both, extracts
 * them into a temporary folder, and prints every problem it finds.
 *
 * `checkPackedGuidance` is the pure core: extracted package roots plus the
 * expected inputs in, a list of problem strings out.
 */
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readdir, readFile, rm, stat } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

import { readFixtures } from '@pathableai/fixtures'
import { ALLOWED_CLIENT_MODULES } from '@pathableai/harness/client-modules'
import {
  implementationOf,
  isInteractiveIn,
  isPublicIn,
  isReactOnly,
  isStaticPublic,
  readEntryPoint,
  readPages,
  renderTarget,
} from '@pathableai/component-pages'

import {
  escapeRegExp,
  internalClassesBySlug as sharedInternalClassesBySlug,
  reactOnlyOutputProblems,
} from '@pathableai/component-docs/react-only'
import { coverageOf } from '@pathableai/component-docs/sources'
import { gatherTarget } from '@pathableai/component-docs/write'
import { extractTarball, packPackage } from './packed-packages.mjs'

const repoRoot = resolve(import.meta.dirname, '..')
const guidanceDir = 'agent-guidance'
const skillRelativePath = 'agent-guidance/pathable-react/SKILL.md'
const componentPagesRelativePath =
  'agent-guidance/pathable-react/references/components'
const stylesGuidanceDir = 'components'
const stylesInternalDir = 'dist/internal'
const maxEntryPointBytes = 8 * 1024
const generatedFolders = [
  'packages/react/agent-guidance/',
  'packages/styles/components/',
]

async function walk(root, directory) {
  let entries
  try {
    entries = await readdir(resolve(root, directory), { withFileTypes: true })
  } catch (error) {
    if (error.code === 'ENOENT') return []
    throw error
  }
  const files = []
  for (const entry of entries) {
    const path = `${directory}/${entry.name}`
    if (entry.isDirectory()) files.push(...(await walk(root, path)))
    else files.push(path)
  }
  return files.sort()
}

async function isFile(path) {
  try {
    return (await stat(path)).isFile()
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return false
    throw error
  }
}

function insideRoot(root, path) {
  const relativePath = relative(root, path)
  return relativePath !== '..' && !relativePath.startsWith(`..${sep}`)
}

/** Returns the problem with the entry point's front matter, or undefined. */
export function frontmatterProblem(markdown) {
  const match = markdown
    .replace(/\r\n?/gu, '\n')
    .match(/^---\n([\s\S]*?)\n---\n/u)
  if (!match) return 'must start with YAML front matter'
  const fields = {}
  for (const line of match[1].split('\n')) {
    const separator = line.indexOf(':')
    if (separator <= 0) return `has an invalid front matter line: ${line}`
    fields[line.slice(0, separator).trim()] = line.slice(separator + 1).trim()
  }
  if (fields.name !== 'pathable-react') {
    return `has the front matter name "${fields.name}", not "pathable-react"`
  }
  if (!fields.description) return 'has an empty front matter description'
  const keys = Object.keys(fields).sort()
  if (keys.join() !== 'description,name') {
    return `front matter may contain only name and description; found ${keys.join(', ')}`
  }
  return undefined
}

/** A plain string export target; conditional targets are not resolved. */
const conditionTarget = (target) =>
  typeof target === 'string' ? target : undefined

/**
 * Maps a `@pathableai/styles/<subpath>` reference through the package
 * `exports` map the way Node does: an exact key first, then the longest
 * matching `*` pattern key. Returns the mapped target, or undefined when no
 * key matches or the target is not a plain string (the styles package
 * exports only plain strings, so a conditional target is reported rather
 * than guessed).
 */
function exportTarget(exportsMap, subpath) {
  if (!exportsMap || typeof exportsMap !== 'object') return undefined
  const key = `./${subpath}`
  if (Object.hasOwn(exportsMap, key) && !key.includes('*')) {
    return conditionTarget(exportsMap[key])
  }
  let best
  for (const pattern of Object.keys(exportsMap)) {
    const star = pattern.indexOf('*')
    if (star === -1) continue
    const head = pattern.slice(0, star)
    const tail = pattern.slice(star + 1)
    if (
      key.length >= pattern.length &&
      key.startsWith(head) &&
      key.endsWith(tail) &&
      (best === undefined || head.length > best.head.length)
    ) {
      best = {
        pattern,
        head,
        match: key.slice(head.length, key.length - tail.length),
      }
    }
  }
  const target = best && conditionTarget(exportsMap[best.pattern])
  return target?.replaceAll('*', best.match)
}

function relativeMarkdownLinks(markdown) {
  const links = []
  for (const match of markdown.matchAll(/(?<!!)\[[^\]]+\]\(([^)]+)\)/gu)) {
    const target = match[1].trim().replace(/^<|>$/gu, '').split('#', 1)[0]
    if (target === '' || /^[a-z][a-z\d+.-]*:/iu.test(target)) continue
    links.push(target)
  }
  return links
}

function stylesReferences(markdown) {
  const paths = []
  for (const match of markdown.matchAll(
    /@pathableai\/styles\/([^\s'"`()[\]<>#,;]+)/gu,
  )) {
    paths.push(match[1].replace(/[.:]+$/u, ''))
  }
  return paths
}

async function linkProblems(root, files) {
  const problems = []
  for (const file of files.filter((name) => name.endsWith('.md'))) {
    const source = resolve(root, file)
    const markdown = await readFile(source, 'utf8')
    for (const target of relativeMarkdownLinks(markdown)) {
      const resolved = resolve(dirname(source), target)
      if (!insideRoot(root, resolved)) {
        problems.push(`${file} has a link that leaves the package: ${target}`)
      } else if (!(await isFile(resolved))) {
        problems.push(`${file} has a broken relative link to ${target}`)
      }
    }
  }
  return problems
}

/** Whether the module text opens with a `'use client'` directive. */
function hasUseClient(text) {
  let rest = text
  for (;;) {
    rest = rest.replace(/^(?:\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/)+/u, '')
    const directive = /^(["'])([^"'\n]*)\1\s*;?/u.exec(rest)
    if (!directive) return false
    if (directive[2] === 'use client') return true
    rest = rest.slice(directive[0].length)
  }
}

/** Problems with the packed React dist: its `'use client'` modules are exactly the allowed ones. */
async function distDirectiveProblems(reactRoot) {
  const found = []
  for (const file of (await walk(reactRoot, 'dist')).filter((name) =>
    /\.m?js$/u.test(name),
  )) {
    if (hasUseClient(await readFile(resolve(reactRoot, file), 'utf8'))) {
      found.push(file)
    }
  }
  const problems = []
  for (const file of found.filter(
    (name) => !ALLOWED_CLIENT_MODULES.includes(name),
  )) {
    problems.push(
      `The packed React package has a 'use client' directive in ${file}, which is not one of the allowed client modules`,
    )
  }
  for (const file of ALLOWED_CLIENT_MODULES.filter(
    (name) => !found.includes(name),
  )) {
    problems.push(
      `The packed React package has no 'use client' directive in ${file}, which is an allowed client module`,
    )
  }
  return problems
}

/** The `@pathableai/styles` ranges the packed React manifest names, other than the exact packed version. */
function stylesRangeProblems(manifest, stylesVersion) {
  const problems = []
  if (manifest.dependencies?.['@pathableai/styles'] === undefined) {
    problems.push(
      'The packed React manifest must depend on @pathableai/styles in dependencies',
    )
  }
  for (const section of [
    'dependencies',
    'peerDependencies',
    'optionalDependencies',
    'devDependencies',
  ]) {
    const range = manifest[section]?.['@pathableai/styles']
    if (range !== undefined && range !== stylesVersion) {
      problems.push(
        `The packed React manifest names @pathableai/styles ${range} in ${section}; it must name exactly the packed version ${stylesVersion}`,
      )
    }
  }
  return problems
}

async function manifestProblems(reactRoot, stylesRoot) {
  const problems = []
  const manifest = JSON.parse(
    await readFile(resolve(reactRoot, 'package.json'), 'utf8'),
  )
  const stylesManifest = JSON.parse(
    await readFile(resolve(stylesRoot, 'package.json'), 'utf8'),
  )
  problems.push(...stylesRangeProblems(manifest, stylesManifest.version))
  problems.push(...(await distDirectiveProblems(reactRoot)))
  if (!manifest.files?.includes(guidanceDir)) {
    problems.push('The React package manifest must publish agent-guidance')
  }
  if (manifest.files?.includes('AGENTS.md')) {
    problems.push(
      'The React package must not publish the contributor-scoped AGENTS.md name',
    )
  }
  const readme = await readFile(resolve(reactRoot, 'README.md'), 'utf8')
  if (!readme.includes(skillRelativePath)) {
    problems.push(
      `The React README must point consumers to ${skillRelativePath}`,
    )
  }
  return problems
}

/**
 * The class names each internal stylesheet of the packed styles package
 * (`dist/internal/<slug>.css`) defines, by page slug: the classes in the
 * selectors of its CSS rules (at-rule preludes such as `@import`, `@media` and
 * `@supports` conditions do not count) that no CSS file outside the internal
 * folder uses in a selector. A public class the internal CSS only references
 * is not internal. Empty when the package ships no internal folder.
 */
export async function internalClassesBySlug(stylesRoot) {
  const all = (await walk(stylesRoot, '.')).filter((name) =>
    name.endsWith('.css'),
  )
  const inInternal = (name) => name.startsWith(`./${stylesInternalDir}/`)
  const internalCss = []
  for (const file of all.filter(inInternal)) {
    internalCss.push([
      file.slice(`./${stylesInternalDir}/`.length).replace(/\.css$/u, ''),
      await readFile(resolve(stylesRoot, file), 'utf8'),
    ])
  }
  const publicCss = []
  for (const file of all.filter((name) => !inInternal(name))) {
    publicCss.push(await readFile(resolve(stylesRoot, file), 'utf8'))
  }
  return sharedInternalClassesBySlug(internalCss, publicCss)
}

/**
 * The class names the packed styles package's internal folder
 * (`dist/internal/`) defines, over every internal stylesheet
 * (internalClassesBySlug).
 */
export async function internalClasses(stylesRoot) {
  const defined = new Set()
  for (const classes of (await internalClassesBySlug(stylesRoot)).values()) {
    for (const name of classes) defined.add(name)
  }
  return defined
}

/** One problem for each internal class `files` of `root` name. */
async function internalClassProblems(root, files, classes) {
  if (classes.size === 0) return []
  const problems = []
  for (const file of files.filter((name) => name.endsWith('.md'))) {
    const markdown = await readFile(resolve(root, file), 'utf8')
    for (const name of [...classes].sort()) {
      if (
        new RegExp(`(?<![\\w-])${escapeRegExp(name)}(?![\\w-])`, 'u').test(
          markdown,
        )
      ) {
        problems.push(
          `${file} names the internal class ${name}, which is not public API: internal classes stay out of guidance`,
        )
      }
    }
  }
  return problems
}

/**
 * The problems of the source fixtures and source pages that name an internal
 * class they may not. An internal class belongs to the component whose slug
 * names the internal stylesheet that defines it, and only when that
 * component's page declares `implementations.styles.visibility:
 * internal`. A fixture or a page of any other component, or of that component
 * without the declaration, must not name it.
 *
 * @param {object} input
 * @param {Map<string, Set<string>>} input.bySlug Internal classes by page slug
 *   (internalClassesBySlug).
 * @param {{ slug: string, file?: string, data?: object, markdown?: string }[]} input.pages
 *   The source component pages.
 * @param {{ folder: string, fixtures: Map<string, { source: string }> }[]} input.fixtures
 *   The source fixtures, by component folder.
 * @returns {string[]}
 */
export function sourceInternalClassProblems({ bySlug, pages, fixtures }) {
  const declares = new Set(
    pages
      .filter(
        (page) => implementationOf(page, 'styles')?.visibility === 'internal',
      )
      .map((page) => page.slug),
  )
  const problems = []
  const scan = (label, owner, text) => {
    for (const [slug, classes] of bySlug) {
      if (owner === slug && declares.has(slug)) continue
      for (const name of [...classes].sort()) {
        if (
          new RegExp(`(?<![\\w-])${escapeRegExp(name)}(?![\\w-])`, 'u').test(
            text,
          )
        ) {
          problems.push(
            `${label} names the internal class ${name}, which the internal styles of "${slug}" define: only the "${slug}" component may use it, and only when its page declares implementations.styles: internal`,
          )
        }
      }
    }
  }
  for (const page of pages) {
    scan(`components/pages/${page.slug}.md`, page.slug, page.markdown ?? '')
  }
  for (const { folder, fixtures: states } of fixtures) {
    for (const [state, { source }] of states) {
      scan(`fixtures/${folder}/${state}.html`, folder, source)
    }
  }
  return problems
}

/**
 * Checks the extracted packages and returns every problem found.
 *
 * @param {object} input
 * @param {string} input.reactRoot Extracted @pathableai/react package root.
 * @param {string} input.stylesRoot Extracted @pathableai/styles package root.
 * @param {Iterable<string>} input.coverage Slugs of the covered components.
 * @param {Map<string, string>} input.generated What the generator writes for
 *   the React guidance: package-relative path to contents.
 * @param {string[]} input.tracked Paths git tracks under the generated folders.
 * @param {{ pages: object[], fixtures: object[] }} [input.sources] The source
 *   pages and fixtures; when given, they are checked for internal classes too
 *   (sourceInternalClassProblems).
 * @returns {Promise<string[]>}
 */
export async function checkPackedGuidance({
  reactRoot,
  stylesRoot,
  coverage,
  generated,
  tracked = [],
  sources,
}) {
  const problems = []
  for (const path of tracked) {
    problems.push(`${path} is generated guidance and must not be committed`)
  }

  problems.push(...(await manifestProblems(reactRoot, stylesRoot)))

  const reactFiles = await walk(reactRoot, guidanceDir)
  const stylesFiles = await walk(stylesRoot, stylesGuidanceDir)

  const skillPath = resolve(reactRoot, skillRelativePath)
  if (!(await isFile(skillPath))) {
    problems.push(
      `${skillRelativePath} is missing from the packed React package`,
    )
  } else {
    const skill = await readFile(skillPath, 'utf8')
    const problem = frontmatterProblem(skill)
    if (problem) problems.push(`${skillRelativePath} ${problem}`)
    const bytes = Buffer.byteLength(skill)
    if (bytes >= maxEntryPointBytes) {
      problems.push(
        `${skillRelativePath} must stay below 8 KiB; it is ${bytes} bytes`,
      )
    }
  }

  if (sources) {
    problems.push(
      ...sourceInternalClassProblems({
        bySlug: await internalClassesBySlug(stylesRoot),
        pages: sources.pages,
        fixtures: sources.fixtures,
      }),
    )
  }
  const internal = await internalClasses(stylesRoot)
  problems.push(
    ...(await internalClassProblems(reactRoot, reactFiles, internal)),
  )
  problems.push(
    ...(await internalClassProblems(stylesRoot, stylesFiles, internal)),
  )

  problems.push(...(await linkProblems(reactRoot, reactFiles)))
  problems.push(...(await linkProblems(stylesRoot, stylesFiles)))

  const stylesExports = JSON.parse(
    await readFile(resolve(stylesRoot, 'package.json'), 'utf8'),
  ).exports
  for (const file of reactFiles.filter((name) => name.endsWith('.md'))) {
    const markdown = await readFile(resolve(reactRoot, file), 'utf8')
    for (const path of new Set(stylesReferences(markdown))) {
      const target = exportTarget(stylesExports, path)
      if (target === undefined) {
        problems.push(
          `${file} references @pathableai/styles/${path}, which is not exported by the packed styles package`,
        )
        continue
      }
      const resolved = resolve(stylesRoot, target)
      if (!insideRoot(stylesRoot, resolved) || !(await isFile(resolved))) {
        problems.push(
          `${file} references @pathableai/styles/${path}, whose export target ${target} is not a file in the packed styles package`,
        )
      }
    }
  }

  const prefix = `${componentPagesRelativePath}/`
  const packedSlugs = new Set(
    reactFiles
      .filter((name) => name.startsWith(prefix) && name.endsWith('.md'))
      .map((name) => name.slice(prefix.length, -'.md'.length)),
  )
  // A React-only page's packed React page prints no Class column. Its code
  // panels naming no internal class is the internalClassProblems rule above,
  // over every packed React page.
  const reactOnlySlugs = new Set(
    (sources?.pages ?? []).filter(isReactOnly).map((page) => page.slug),
  )
  for (const file of reactFiles.filter((name) => name.startsWith(prefix))) {
    const slug = file.slice(prefix.length, -'.md'.length)
    if (!file.endsWith('.md') || !reactOnlySlugs.has(slug)) continue
    problems.push(
      ...reactOnlyOutputProblems({
        file,
        slug,
        text: await readFile(resolve(reactRoot, file), 'utf8'),
        internalClasses: [],
      }),
    )
  }
  // A page static in styles and interactive in React shows its behaviour only
  // on its React page, so the packed page must have the generated section.
  for (const page of sources?.pages ?? []) {
    const { slug } = page
    if (
      !packedSlugs.has(slug) ||
      !isStaticPublic(page, 'styles') ||
      !isPublicIn(page, 'react') ||
      !isInteractiveIn(page, 'react')
    ) {
      continue
    }
    const file = `${prefix}${slug}.md`
    const text = await readFile(resolve(reactRoot, file), 'utf8')
    if (!/^### Behaviour$/mu.test(text)) {
      problems.push(
        `${file} has no "### Behaviour" section, but "${slug}" is interactive in React`,
      )
    }
  }
  const covered = new Set(coverage)
  for (const slug of [...covered].sort()) {
    if (!packedSlugs.has(slug)) {
      problems.push(`The packed React component pages are missing ${slug}`)
    }
  }
  for (const slug of [...packedSlugs].sort()) {
    if (!covered.has(slug)) {
      problems.push(
        `The packed React component pages include uncovered ${slug}`,
      )
    }
  }

  for (const file of reactFiles) {
    if (!generated.has(file)) {
      problems.push(
        `${file} is not written by the generator from the shared sources`,
      )
    } else if (
      (await readFile(resolve(reactRoot, file), 'utf8')) !== generated.get(file)
    ) {
      problems.push(`${file} differs from what the generator writes`)
    }
  }
  for (const file of generated.keys()) {
    if (!reactFiles.includes(file)) {
      problems.push(`${file} is written by the generator but not packed`)
    }
  }

  return problems
}

/** The checkout's @pathableai/react package folder, found by package resolution. */
function reactPackageRoot() {
  return dirname(
    createRequire(import.meta.url).resolve('@pathableai/react/package.json'),
  )
}

/**
 * What the generator writes for the React guidance, built in-process the way
 * scripts/component-docs/cli.mjs does for its `react` target. It renders the
 * className page's examples through a cache under the React package's
 * `.cache` folder, which it writes and removes; the guidance itself is not
 * written to disk.
 */
export async function expectedReactGuidance() {
  const pages = readPages()
  const coverage = await coverageOf()
  const reactRoot = reactPackageRoot()
  const toPackagePath = (path) => relative(reactRoot, path).split(sep).join('/')

  const generated = new Map()
  const files = renderTarget(
    'react',
    await gatherTarget('react', {
      pages,
      coverage,
      entryPoint: readEntryPoint(),
      classNamePage: true,
      packageDir: reactRoot,
      manifest: '@pathableai/styles/css/manifest.json',
      cache: join(reactRoot, '.cache', 'component-docs'),
    }),
  )
  for (const [file, contents] of files) {
    generated.set(
      toPackagePath(join(reactRoot, componentPagesRelativePath, file)),
      contents,
    )
  }
  return { coverage: [...coverage.keys()], generated }
}

function trackedGeneratedPaths() {
  const output = execFileSync('git', ['ls-files', '--', ...generatedFolders], {
    cwd: repoRoot,
    encoding: 'utf8',
  })
  return output.split('\n').filter(Boolean)
}

async function packAndExtract(packageName, destination) {
  const tarball = await packPackage(packageName, destination)
  const slug = packageName.replace('@', '').replace('/', '-')
  return extractTarball(tarball, join(destination, `${slug}-extracted`))
}

async function main() {
  if (!existsSync(resolve(reactPackageRoot(), skillRelativePath))) {
    throw new Error(
      `${skillRelativePath} is generated at build time and is missing: run \`pnpm --filter @pathableai/styles build\` then \`pnpm --filter @pathableai/react build\` first`,
    )
  }
  const temporaryRoot = await mkdtemp(join(tmpdir(), 'pathable-guidance-'))
  try {
    const stylesRoot = await packAndExtract('@pathableai/styles', temporaryRoot)
    const reactRoot = await packAndExtract('@pathableai/react', temporaryRoot)
    const { coverage, generated } = await expectedReactGuidance()
    const problems = await checkPackedGuidance({
      reactRoot,
      stylesRoot,
      coverage,
      generated,
      tracked: trackedGeneratedPaths(),
      sources: { pages: readPages(), fixtures: readFixtures() },
    })
    if (problems.length > 0) {
      for (const problem of problems)
        console.error(`[agent-guidance] ${problem}`)
      process.exitCode = 1
      return
    }
    console.log(
      `[agent-guidance] Packed guidance passed: ${generated.size} React files, ${coverage.length} components`,
    )
  } finally {
    await rm(temporaryRoot, { recursive: true, force: true })
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main().catch((error) => {
    console.error(`[agent-guidance] ${error.message}`)
    process.exitCode = 1
  })
}

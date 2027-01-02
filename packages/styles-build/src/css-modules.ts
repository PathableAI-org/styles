/**
 * The modules of dist/css/: base, utilities, one per component wrapper, the
 * shared modules (shared-input and shared-alert, USWDS rules several wrappers
 * use, and shared-form-control and shared-form-control-box, rules moved out of
 * a wrapper that style other modules' markup) and the manifest, which lists
 * each module's owned `pathable-*` classes and the modules it requires.
 *
 * A wrapper holding rules whose selector lists style other modules' markup
 * gives those modules a false dependency on it (the USWDS placeholder rules
 * land in the first segment that loads them, button). Those rules move to a
 * shared module per exact span, named in SHARED_SPAN_NAMES, which each module
 * styled by them requires. Order within the wrapper's position is kept, so
 * the concatenated modules still equal the bundle's components rules.
 *
 * The modules are slices of dist/styles.css. The components layer is compiled
 * once with marker modules between the statements of pathable-all.scss, its
 * usa- selectors are removed as the build removes the bundle's, and the
 * output is split at the markers, and the segments must equal the bundle's
 * `pathable.components` rules exactly. Base and utilities are the bundle's
 * `pathable.base` and `pathable.utilities` blocks. A page that loads modules
 * in manifest order therefore loads a subset of the bundle's rules in bundle
 * order.
 */

import { readUtilityClasses } from '@pathableai/component-docs/utilities'
import { Result, Schema } from 'effect'
import postcss, { type AtRule, type ChildNode, type Root } from 'postcss'
import selectorParser from 'postcss-selector-parser'
import type * as sass from 'sass'

import { readCss } from './css-reader.ts'

/** pathable-all.scss leaves out a wrapper file. */
export class NotForwarded extends Schema.TaggedError<NotForwarded>()(
  'NotForwarded',
  { missing: Schema.Array(Schema.String) },
) {
  override get message(): string {
    return `pathable-all.scss does not forward: ${this.missing.join(', ')}`
  }
}

/** The compiled components layer starts with rules of no segment. */
export class RulesBeforeMarker extends Schema.TaggedError<RulesBeforeMarker>()(
  'RulesBeforeMarker',
  {},
) {
  override get message(): string {
    return 'components layer has rules before the first marker'
  }
}

/** The segments are not the bundle's component rules. */
export class SegmentsDiffer extends Schema.TaggedError<SegmentsDiffer>()(
  'SegmentsDiffer',
  { detail: Schema.String },
) {
  override get message(): string {
    return this.detail
  }
}

/** The rules of a wrapper cannot move to shared modules. */
export class SharedRulesInvalid extends Schema.TaggedError<SharedRulesInvalid>()(
  'SharedRulesInvalid',
  { detail: Schema.String },
) {
  override get message(): string {
    return this.detail
  }
}

/** Two modules would have one file name. */
export class DuplicateModule extends Schema.TaggedError<DuplicateModule>()(
  'DuplicateModule',
  { name: Schema.String },
) {
  override get message(): string {
    return `two modules would be named ${this.name}; one file would overwrite the other`
  }
}

/** A segment has no rule and no shared segment holds them. */
export class EmptySegment extends Schema.TaggedError<EmptySegment>()(
  'EmptySegment',
  { id: Schema.String },
) {
  override get message(): string {
    return `segment ${this.id} is empty`
  }
}

/** The classes the modules own are not the bundle's, each once. */
export class CoverageMismatch extends Schema.TaggedError<CoverageMismatch>()(
  'CoverageMismatch',
  { detail: Schema.String },
) {
  override get message(): string {
    return this.detail
  }
}

/** The manifest the build made is not one a reader can decode. */
export class ManifestRejected extends Schema.TaggedError<ManifestRejected>()(
  'ManifestRejected',
  { cause: Schema.Defect() },
) {
  override get message(): string {
    const reason =
      this.cause instanceof Error ? this.cause.message : String(this.cause)
    return `the CSS module manifest is not valid: ${reason}`
  }
}

/** The shape of dist/css/manifest.json. */
export const CssManifest = Schema.Struct({
  modules: Schema.Array(
    Schema.Struct({
      name: Schema.String,
      file: Schema.String,
      classes: Schema.Array(Schema.String),
      requires: Schema.Array(Schema.String),
    }),
  ),
})

const encodeManifest = Schema.encodeResult(CssManifest)
const decodeManifestText = Schema.decodeUnknownResult(
  Schema.fromJsonString(CssManifest),
)

/** The manifest the text of dist/css/manifest.json holds. */
export const decodeManifest = (text: string) =>
  Result.mapError(
    decodeManifestText(text),
    (cause) => new ManifestRejected({ cause }),
  )

/** The text of dist/css/manifest.json, which `decodeManifest` accepts. */
export const manifestText = (
  manifest: typeof CssManifest.Type,
): Result.Result<string, ManifestRejected> =>
  Result.gen(function* () {
    const encoded = yield* Result.mapError(
      encodeManifest(manifest),
      (cause) => new ManifestRejected({ cause }),
    )
    const text = `${JSON.stringify(encoded, null, 2)}\n`
    yield* decodeManifest(text)
    return text
  })

/** A module's name and the classes its CSS names. */
export interface Component {
  readonly name: string
  readonly classes: ReadonlySet<string>
  readonly css?: string
}

/** The CSS of one module or segment. */
export interface Segment {
  readonly id: string
  readonly css: string
}

/** The compiled nodes between two markers. */
export interface NodeSegment {
  readonly id: string
  readonly nodes: ReadonlyArray<ChildNode>
}

/** Modules in manifest order, from the text of pathable-all.scss. */
export function wrapperNames(allScss: string): Array<string> {
  return [
    ...allScss.matchAll(/^@forward\s+'pathable-([a-z0-9-]+)'\s*;/gmu),
  ].map((match) => match[1] ?? '')
}

/** Fails if a non-partial pathable-*.scss file is not forwarded by pathable-all. */
export function assertAllForwarded(
  fileNames: ReadonlyArray<string>,
  names: ReadonlyArray<string>,
): Result.Result<void, NotForwarded> {
  const missing = fileNames
    .filter((file) => /^pathable-.+\.scss$/u.test(file))
    .filter((file) => file !== 'pathable-all.scss')
    .map((file) => file.slice('pathable-'.length, -'.scss'.length))
    .filter((name) => !names.includes(name))
  return missing.length > 0
    ? Result.fail(new NotForwarded({ missing }))
    : Result.succeed(undefined)
}

/** Rewrites `../` asset URLs to resolve from dist/css/ rather than dist/. */
export function rewriteAssetUrls(css: string): string {
  return css.replace(/url\(\s*(["']?)\.\.\//gu, 'url($1../../')
}

/** The `pathable-*` classes in a stylesheet's selectors. */
export function pathableClasses(css: string): Set<string> {
  const classes = new Set<string>()
  for (const name of readCss(css).classes)
    if (name.startsWith('pathable-')) classes.add(name)
  return classes
}

/** Per class, how many complex selectors (selector-list items) in `css` name it. */
function selectorCounts(css: string | undefined) {
  const counts = new Map<string, number>()
  if (!css) return counts
  postcss.parse(css).walkRules((rule) => {
    selectorParser((selectors) => {
      selectors.each((selector) => {
        const seen = new Set<string>()
        ;(selector as selectorParser.Selector).walkClasses((node) => {
          seen.add(node.value)
        })
        for (const cls of seen) counts.set(cls, (counts.get(cls) ?? 0) + 1)
      })
    }).processSync(rule.selector)
  })
  return counts
}

/**
 * Assigns each class to one module. `components` is a list of
 * `{ name, classes, css }` in manifest order (`shared-*` names are shared
 * segments, not wrappers); `utilityClasses` is a Set. Returns a Map
 * class -> owner name. In order: a utility class goes to `utilities`; a
 * wrapper whose `pathable-<name>` is the class goes to that wrapper; among
 * wrappers whose CSS names the class, the longest `pathable-<name>` prefix
 * wins; otherwise the module with the most complex selectors naming it, the
 * earlier module on a tie.
 */
export function assignOwners(
  components: ReadonlyArray<Component>,
  utilityClasses: ReadonlySet<string>,
): Map<string, string> {
  const owners = new Map<string, string>()
  for (const name of utilityClasses) owners.set(name, 'utilities')
  const wrappers = components.filter(({ name }) => !name.startsWith('shared-'))
  const counts = new Map(
    components.map(({ name, css }) => [name, selectorCounts(css)]),
  )
  const all = new Set(components.flatMap(({ classes }) => [...classes]))
  for (const cls of all) {
    if (owners.has(cls)) continue
    const exact = wrappers.find(({ name }) => `pathable-${name}` === cls)
    if (exact) {
      owners.set(cls, exact.name)
      continue
    }
    const byPrefix = wrappers
      .filter(({ name, classes }) => {
        const prefix = `pathable-${name}`
        return (
          classes.has(cls) &&
          (cls.startsWith(`${prefix}-`) || cls.startsWith(`${prefix}_`))
        )
      })
      .sort((a, b) => b.name.length - a.name.length)
    const longest = byPrefix[0]
    if (longest) {
      owners.set(cls, longest.name)
      continue
    }
    let best: string | null = null
    let bestCount = 0
    for (const { name } of components) {
      const count = counts.get(name)?.get(cls) ?? 0
      if (count > bestCount) {
        best = name
        bestCount = count
      }
    }
    owners.set(
      cls,
      best ?? components.find(({ classes }) => classes.has(cls))!.name,
    )
  }
  return owners
}

const FORWARD = /^@forward\s+'pathable-([a-z0-9-]+)'\s*;/u
const USWDS_USE = /^@use\s+'usa-([a-z0-9-]+)\/src\/styles'\s+as\s+usa-\1\s*;/u
const MARKER = /^!?\s*pathable-segment (\S+)\s*$/u

/** Segment ids in cascade order: a wrapper name, or `shared-<p>` for a USWDS use. */
export function segmentIds(allScss: string): Array<string> {
  const ids: Array<string> = []
  for (const line of allScss.split('\n')) {
    const forward = FORWARD.exec(line)
    const use = USWDS_USE.exec(line)
    if (forward) ids.push(forward[1] ?? '')
    else if (use) ids.push(`shared-${use[1]}`)
  }
  return ids
}

/** pathable-all.scss with a marker `@use` before each forward and USWDS use. */
export function withMarkers(allScss: string): string {
  return allScss
    .split('\n')
    .map((line) => {
      const forward = FORWARD.exec(line)
      const use = USWDS_USE.exec(line)
      const id = forward ? forward[1] : use ? `shared-${use[1]}` : null
      return id ? `@use 'pathable-segment:${id}';\n${line}` : line
    })
    .join('\n')
}

const segmentImporter = (
  all: string,
  ids: ReadonlyArray<string>,
): sass.Importer<'sync'> => ({
  canonicalize(url) {
    // Relative loads from the in-memory copy also arrive here as
    // `pathable-segment:<name>`; only the marker ids and the copy are ours.
    const id = url.startsWith('pathable-segment:')
      ? url.slice('pathable-segment:'.length)
      : null
    return id !== null && (id === 'all' || ids.includes(id))
      ? new URL(url)
      : null
  },
  load(canonicalUrl) {
    const id = canonicalUrl.pathname
    const contents = id === 'all' ? all : `/*! pathable-segment ${id} */\n`
    return { contents, syntax: id === 'all' ? 'scss' : 'css' }
  },
})

/**
 * The compile of the components layer with a marker before each segment of
 * `allScss`: its source and the importer that serves the markers.
 */
export function componentsCompile(allScss: string): {
  readonly source: string
  readonly importers: Array<sass.Importer<'sync'>>
} {
  const source = `@use 'uswds-theme';
@use 'layers';
@use 'sass:meta';
@layer pathable.components {
  @include meta.load-css('pathable-segment:all');
}
`
  return {
    source,
    importers: [segmentImporter(withMarkers(allScss), segmentIds(allScss))],
  }
}

/**
 * Splits the children of the compiled components layer at the marker
 * comments. Returns `[{ id, nodes }]` in order; the markers are dropped.
 */
export function splitSegments(
  children: ReadonlyArray<ChildNode>,
): Result.Result<Array<NodeSegment>, RulesBeforeMarker> {
  const segments: Array<{ id: string; nodes: Array<ChildNode> }> = []
  for (const node of children) {
    const marker = node.type === 'comment' ? MARKER.exec(node.text) : null
    if (marker) {
      segments.push({ id: marker[1] ?? '', nodes: [] })
      continue
    }
    const segment = segments.at(-1)
    if (segment) {
      segment.nodes.push(node)
    } else if (node.type !== 'comment') {
      return Result.fail(new RulesBeforeMarker())
    }
  }
  return Result.succeed(segments)
}

const withoutComments = (nodes: ReadonlyArray<ChildNode>) =>
  nodes.filter((node) => node.type !== 'comment').map((node) => node.toString())

/** The children of every block of the named top-level `@layer`, in order. */
export function layerChildren(root: Root, layer: string): Array<ChildNode> {
  const children: Array<ChildNode> = []
  root.each((node) => {
    if (node.type !== 'atrule') return
    const atRule: AtRule = node
    if (atRule.name === 'layer' && atRule.nodes) {
      if (atRule.params.replace(/\s+/gu, '') === layer) {
        children.push(...atRule.nodes)
      }
    }
  })
  return children
}

/** Fails unless the segments, concatenated, equal the bundle's component rules. */
export function assertSegmentsMatchBundle(
  segments: ReadonlyArray<{ readonly nodes: ReadonlyArray<ChildNode> }>,
  bundleNodes: ReadonlyArray<ChildNode>,
): Result.Result<void, SegmentsDiffer> {
  const mine = withoutComments(segments.flatMap(({ nodes }) => nodes))
  const theirs = withoutComments(bundleNodes)
  if (mine.length !== theirs.length) {
    return Result.fail(
      new SegmentsDiffer({
        detail: `segments hold ${mine.length} rules; dist/styles.css holds ${theirs.length} in pathable.components`,
      }),
    )
  }
  const at = mine.findIndex((text, index) => text !== theirs[index])
  return at === -1
    ? Result.succeed(undefined)
    : Result.fail(
        new SegmentsDiffer({
          detail: `segment rule ${at} differs from dist/styles.css:\n${mine[at]}\nvs\n${theirs[at]}`,
        }),
      )
}

/**
 * The owners M such that a complex selector (one item of a selector list) in
 * `css` has non-utility `pathable-*` classes that M owns alone: a rule for
 * M's markup that needs no other component.
 */
function soleOwnersIn(
  css: string,
  owners: ReadonlyMap<string, string>,
  utilityClasses: ReadonlySet<string>,
): Set<string> {
  const found = new Set<string>()
  postcss.parse(css).walkRules((rule) => {
    selectorParser((selectors) => {
      selectors.each((selector) => {
        const classes = new Set<string>()
        let needsUsaMarkup = false
        ;(selector as selectorParser.Selector).walkClasses((node) => {
          // A usa-* class outside a pseudo-class argument only matches USWDS
          // markup, so the selector never applies to PathAble markup alone.
          if (
            node.value.startsWith('usa-') &&
            node.parent?.parent?.type !== 'pseudo'
          )
            needsUsaMarkup = true
          if (
            node.value.startsWith('pathable-') &&
            !utilityClasses.has(node.value)
          )
            classes.add(node.value)
        })
        if (needsUsaMarkup) return
        const names = new Set([...classes].map((cls) => owners.get(cls)))
        const [only] = names
        if (names.size === 1 && only !== undefined) found.add(only)
      })
    }).processSync(rule.selector)
  })
  return found
}

/**
 * For each module, the modules it requires: base, plus every other component
 * module N holding a rule that applies to its markup alone (`soleOwnersIn`).
 */
export function deriveRequires(
  modules: ReadonlyArray<{ readonly name: string; readonly css: string }>,
  owners: ReadonlyMap<string, string>,
  utilityClasses: ReadonlySet<string>,
): Array<Array<string>> {
  const inner = modules.filter(
    ({ name }) => name !== 'base' && name !== 'utilities',
  )
  const soleOwners = new Map(
    inner.map(({ name, css }) => [
      name,
      soleOwnersIn(css, owners, utilityClasses),
    ]),
  )
  return modules.map(({ name }) => {
    if (name === 'base') return []
    if (name === 'utilities') return ['base']
    const needed = new Set(['base'])
    for (const other of inner) {
      if (other.name !== name && soleOwners.get(other.name)?.has(name))
        needed.add(other.name)
    }
    return modules.map((m) => m.name).filter((n) => needed.has(n))
  })
}

/**
 * Shared modules for rules a wrapper holds only because USWDS emitted them in
 * the first segment that loaded a placeholder. Keyed by the sorted span.
 */
const SHARED_SPAN_NAMES: ReadonlyMap<string, string> = new Map([
  [
    'checkbox,fieldset,hint,input,input-prefix-suffix,radio,range,select,textarea',
    'shared-form-control',
  ],
  [
    'input,input-prefix-suffix,range,select,textarea',
    'shared-form-control-box',
  ],
])

/**
 * The modules a top-level node styles: the union of `soleOwnersIn` over its
 * rules (an at-rule's nested rules included). Empty when it names no
 * component markup.
 */
function nodeSpan(
  node: ChildNode,
  owners: ReadonlyMap<string, string>,
  utilityClasses: ReadonlySet<string>,
) {
  if (node.type === 'comment') return new Set<string>()
  return soleOwnersIn(node.toString(), owners, utilityClasses)
}

/** The text of `nodes` as one stylesheet. */
export const nodesCss = (nodes: ReadonlyArray<ChildNode>): string =>
  nodes
    .map((node) => node.clone())
    .reduce((root, node) => root.append(node), postcss.root())
    .toString()
    .trim()

function sharedNameFor(
  holder: string,
  span: ReadonlySet<string>,
): Result.Result<string, SharedRulesInvalid> {
  const key = [...span].sort().join(',')
  const name = SHARED_SPAN_NAMES.get(key)
  return name
    ? Result.succeed(name)
    : Result.fail(
        new SharedRulesInvalid({
          detail: `segment ${holder} holds a rule for {${key}} that has no shared module name; add it to SHARED_SPAN_NAMES`,
        }),
      )
}

/**
 * Moves rules that style other modules' markup out of the wrapper holding
 * them. `segments` is `[{ id, css }]` in manifest order. A module M depends
 * falsely on wrapper H when some node of H spans M while another node of H
 * has a non-empty span without M. Each node whose span holds such an M moves
 * to a shared module named for its exact span (`SHARED_SPAN_NAMES`), placed
 * at H's position in run order. Fails on an unnamed span, on two
 * non-adjacent runs for one destination within one segment, and when H would
 * be left empty. The same span extracted from two wrappers yields two modules
 * of one name, which this function does not detect; `planModules` fails on
 * that.
 * `shared-*` segments are untouched. Nodes with an empty span follow the node
 * before them (the first follows the node after it).
 */
export function extractSharedRules(
  segments: ReadonlyArray<Segment>,
  owners: ReadonlyMap<string, string>,
  utilityClasses: ReadonlySet<string>,
): Result.Result<Array<Segment>, SharedRulesInvalid> {
  return Result.gen(function* () {
    const result: Array<Segment> = []
    for (const segment of segments) {
      if (segment.id.startsWith('shared-')) {
        result.push(segment)
        continue
      }
      const nodes = postcss.parse(segment.css).nodes
      const spans = nodes.map((node) => nodeSpan(node, owners, utilityClasses))
      const falseM = new Set<string>()
      for (const span of spans) {
        for (const m of span) {
          if (
            m !== segment.id &&
            spans.some((other) => other.size > 0 && !other.has(m))
          )
            falseM.add(m)
        }
      }
      if (falseM.size === 0) {
        result.push(segment)
        continue
      }
      const resolved: Array<string | null> = []
      for (const span of spans) {
        if ([...span].some((m) => falseM.has(m))) {
          resolved.push(yield* sharedNameFor(segment.id, span))
        } else {
          resolved.push(span.size > 0 ? segment.id : null)
        }
      }
      for (let i = 0; i < resolved.length; i++) {
        if (resolved[i] !== null) continue
        let j = i - 1
        while (j >= 0 && resolved[j] === null) j--
        if (j >= 0) resolved[i] = resolved[j]!
        else {
          j = i + 1
          while (j < resolved.length && resolved[j] === null) j++
          resolved[i] = resolved[j] ?? segment.id
        }
      }
      const runs: Array<{ id: string; nodes: Array<ChildNode> }> = []
      resolved.forEach((dest, i) => {
        const id = dest ?? segment.id
        const last = runs.at(-1)
        if (last?.id === id) last.nodes.push(nodes[i]!)
        else runs.push({ id, nodes: [nodes[i]!] })
      })
      const ids = runs.map(({ id }) => id)
      const repeated = ids.find((id, i) => ids.indexOf(id) !== i)
      if (repeated) {
        return yield* Result.fail(
          new SharedRulesInvalid({
            detail: `segment ${segment.id} has non-adjacent runs for ${repeated}; the bundle's cascade order could not be kept`,
          }),
        )
      }
      if (!ids.includes(segment.id)) {
        return yield* Result.fail(
          new SharedRulesInvalid({
            detail: `segment ${segment.id} would be left empty`,
          }),
        )
      }
      for (const run of runs) {
        result.push({ id: run.id, css: nodesCss(run.nodes) })
      }
    }
    return result
  })
}

/** One module of dist/css/. */
export interface Module {
  readonly name: string
  readonly css: string
  readonly classes: Array<string>
  readonly requires: Array<string>
}

/**
 * Builds the module list in manifest order. `segments` is `[{ id, css }]`;
 * `baseCss` and `utilitiesCss` are the bundle's layer contents.
 */
export function planModules({
  segments: rawSegments,
  baseCss,
  utilitiesCss,
}: {
  readonly segments: ReadonlyArray<Segment>
  readonly baseCss: string
  readonly utilitiesCss: string
}): Result.Result<Array<Module>, SharedRulesInvalid | DuplicateModule> {
  return Result.gen(function* () {
    const utilityClasses = new Set(
      [...readUtilityClasses(utilitiesCss)].filter((name) =>
        name.startsWith('pathable-'),
      ),
    )
    const rawComponents = rawSegments.map(({ id, css }) => ({
      name: id,
      css,
      classes: pathableClasses(css),
    }))
    const owners = assignOwners(rawComponents, utilityClasses)
    const components = (yield* extractSharedRules(
      rawSegments,
      owners,
      utilityClasses,
    )).map(({ id, css }) => ({ name: id, css }))
    const duplicate = components.find(
      ({ name }, i) => components.findIndex((c) => c.name === name) !== i,
    )
    if (duplicate) {
      return yield* Result.fail(new DuplicateModule({ name: duplicate.name }))
    }
    const modules = [
      { name: 'base', css: baseCss },
      ...components,
      { name: 'utilities', css: utilitiesCss },
    ]
    const requires = deriveRequires(modules, owners, utilityClasses)
    return modules.map((module, index) => ({
      name: module.name,
      css: module.css,
      classes:
        module.name === 'utilities'
          ? [...utilityClasses].sort()
          : [...owners]
              .filter(([, owner]) => owner === module.name)
              .map(([cls]) => cls)
              .sort(),
      requires: requires[index] ?? [],
    }))
  })
}

/**
 * Drops each empty segment. A wrapper whose rules sit in the shared segment
 * of the same name (`icon`, `shared-icon`: the USWDS module was loaded first,
 * so the wrapper's `@extend` rules landed there) gives its name to that
 * segment. Any other empty segment fails.
 */
export function resolveEmptySegments(
  segments: ReadonlyArray<NodeSegment>,
): Result.Result<Array<NodeSegment>, EmptySegment> {
  const empty = (segment: NodeSegment) =>
    withoutComments(segment.nodes).length === 0
  const result: Array<NodeSegment> = []
  for (const segment of segments) {
    if (!empty(segment)) {
      const taker = segments.find(
        (other) =>
          other.id !== segment.id &&
          empty(other) &&
          `shared-${other.id}` === segment.id,
      )
      result.push(taker ? { ...segment, id: taker.id } : segment)
    } else if (
      !segments.some(
        (other) => other.id === `shared-${segment.id}` && !empty(other),
      )
    ) {
      return Result.fail(new EmptySegment({ id: segment.id }))
    }
  }
  return Result.succeed(result)
}

/** One module file: the layer order statement, then the content in its layer. */
export function moduleFile(layer: string, nodesCss: string): string {
  const body = `@layer pathable.base, pathable.components, pathable.utilities;\n@layer pathable.${layer} {\n${nodesCss}\n}\n`
  return /\P{ASCII}/u.test(body) ? `@charset "UTF-8";\n${body}` : body
}

/** Fails unless every class in the bundle is owned once and every owned class is in the bundle. */
export function assertCoverage(
  modules: ReadonlyArray<{
    readonly name: string
    readonly classes: ReadonlyArray<string>
  }>,
  bundleClasses: ReadonlySet<string>,
): Result.Result<void, CoverageMismatch> {
  const fail = (detail: string) => Result.fail(new CoverageMismatch({ detail }))
  const seen = new Map<string, string>()
  for (const { name, classes } of modules) {
    for (const cls of classes) {
      if (seen.has(cls)) {
        return fail(`.${cls} is owned by both ${seen.get(cls)} and ${name}`)
      }
      seen.set(cls, name)
    }
  }
  const unowned = [...bundleClasses].filter((cls) => !seen.has(cls))
  if (unowned.length > 0) {
    return fail(
      `classes in dist/styles.css owned by no module: ${unowned.join(', ')}`,
    )
  }
  const extra = [...seen.keys()].filter((cls) => !bundleClasses.has(cls))
  if (extra.length > 0) {
    return fail(
      `classes owned by a module but not in dist/styles.css: ${extra.join(', ')}`,
    )
  }
  return Result.succeed(undefined)
}

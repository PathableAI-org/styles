/**
 * Pure renderers: one source page and its sources in, one target's output
 * out. Nothing here reads or writes files.
 *
 *   render(page, 'styles', sources)     the @pathableai/styles page (Markdown)
 *   render(page, 'react', sources)      the @pathableai/react page (Markdown)
 *   render(page, 'storybook', sources)  { mdx, stories } for the styles Storybook
 *
 * `page` is { slug, markdown, data }, as readPages() returns it. `sources` is
 * { fixtures, examples, covered, guarantees, stylesPage, titles, cssFiles }:
 * `fixtures` maps state to { description, html } (see sources.mjs);
 * `examples` maps state to the React example source
 * (fixtures/<slug>/<state>.jsx, verbatim), or is undefined when the React
 * package does not cover the component. A covered folder needs an example for
 * every fixture. The React target also takes `covered` (the set of slugs that
 * have a React page, for links between pages), `guarantees` (the shared React
 * Guarantees block, inserted at the end of the page's `## Guarantees`
 * section) and `stylesPage` (the shared section appended at the end, with
 * `{{slug}}` replaced). Storybook shows every state with its HTML under the
 * live preview and, when the folder has React examples, the state's React
 * example verbatim after it (`componentDocs.react`), and shows the page's
 * React-only blocks labelled as such. Without React examples it documents the
 * HTML and CSS only and skips the React blocks. It hides the story file that
 * backs the previews from the sidebar. `titles` (Storybook target only, optional)
 * maps the slug of every page that has a Storybook page to its title, so a
 * link to another page can be rewritten to its docs route (rewritePageLinks).
 * `cssFiles` (styles target) lists the CSS module file names the page needs,
 * in manifest order, for `<!-- css-files -->`: the styles page shows them as
 * `@import` lines, and the react and storybook targets render nothing for it.
 * A page static and public in styles must have exactly one
 * `<!-- css-files -->`; no other page may have one.
 * `<!-- variants -->` renders the page's Variants table on every target from
 * the `variants` front matter: one row per value with its axis, its styles
 * binding (`none` or a modifier class) and its description. A page static and public in styles
 * with variants must have exactly one, and no other page may have one.
 * Every value must be an object with a non-empty `description` and a `styles`
 * binding; otherwise the render throws ComponentDocsError naming the page,
 * axis and value, so the styles build, the React build and Storybook all fail.
 * On the react target the table gains a React column (`width="2xs"`) from each
 * value's `react: { prop, value }` binding.
 *
 * `<!-- accessibility -->` renders the page's `## Accessibility` section from
 * the `accessibility` front matter on the styles and storybook targets, and
 * nothing on the react target: an intro, a table of the claimed families
 * (FAMILIES order) with their criteria and examples, the non-colour cues of the
 * colour-alone claim and the families not claimed with their reasons. It shows
 * no selectors, regions or check names. A page whose front matter has
 * `accessibility` must have exactly one placeholder, a page without it none,
 * and it must be the last block of the page's `## Guarantees` section;
 * otherwise the render throws ComponentDocsError, as it does for a declaration
 * that is not a mapping with a "families" mapping, and for a family entry it
 * could not render: a "not-applicable" that is not a string, "cases" that is
 * not a list, a case that is not a string or a colour-alone cue that is not a
 * string. Every target also drops the
 * top-level `accessibility` key from the front matter it writes
 * (stripDeclarations).
 *
 * A covered page static and public in styles declares its React side in the `react` front
 * matter (`export`, and `props`: a list of { name, description }), and every
 * variant value binds a React prop and value. The React target throws
 * ComponentDocsError for a missing or malformed declaration (see
 * reactDeclarationProblems; check-component-pages applies the page declaration
 * schema's shape rules to an uncovered page that declares `react`), and inserts a generated `## Props`
 * section (the export, the declared props and one row per bound variant axis)
 * immediately before the page's `## Variants` heading. The props check
 * (react-props.mjs) compares the declarations with the built types.
 * An optional `react.additional-exports` list declares further public exports
 * that render part of the component's examples, such as `AccordionItem` beside
 * `Accordion` or `CardGroup` around `Card` (each `{ export, classes, props }`,
 * no variant bindings; `classes` lists the pathable-* classes it renders,
 * which the class index credits to it), shown after the main export's table.
 * A React-only page (public in React, internal in styles) declares no
 * `classes` on a further export. Its React page prints no Class column in the
 * variants table, puts the Props section before `## Variants` (or before
 * `## Guarantees` when it has none) and replaces `<!-- behaviour -->` with
 * the Behaviour section generated from `sources.behaviour` (behaviour.ts);
 * the React target throws ComponentDocsError when that is missing. The styles
 * target writes no page for it.
 * The styles target does not show them: it removes the top-level `react` front
 * matter key and every `react` key inside a variant value (stripDeclarations),
 * at the node ranges of the front matter YAML, so the rest of the front matter stays byte for byte, and the
 * installed styles page keeps its text. It parses the result and compares it
 * with the page data minus those keys, and throws ComponentDocsError for a
 * declaration it cannot strip (flow style, or `react` first in a list item).
 *
 * A page with no placeholder renders to itself, byte for byte, for the
 * Markdown targets. A settings page (`kind: settings`) has no fixtures and
 * renders for the Storybook target only (write.mjs skips it for the others);
 * its `stories` is undefined.
 */

import { isDeepStrictEqual } from 'node:util'

import { headingRange } from 'mdast-util-heading-range'
import {
  isMap,
  isNode,
  isScalar,
  isSeq,
  type Pair,
  parse,
  parseDocument,
  type YAMLMap,
} from 'yaml'

import {
  FAMILIES,
  accessibilityProblems as schemaAccessibilityProblems,
  reactProblems,
  variantProblems,
} from '../declaration.ts'
import type { Page } from '../front-matter.ts'
import {
  type ImplementationsPage,
  isMapping,
  clientOnlyStates,
  isInteractiveIn,
  isInternalOnly,
  isPublicIn,
  isReactOnly,
  isStaticPublic,
  notesReactBehaviour,
  showsReactBehaviour,
} from '../implementations.ts'
import { type MarkdownTree, markdownTree, positionOf } from '../markdown.ts'
import { type Behaviour, renderBehaviour } from './behaviour.ts'
import { arrayOf, member, optionalMember, textOf } from './narrow.ts'
import {
  ComponentDocsError,
  findPlaceholders,
  type Segment,
  segment,
} from './segments.ts'

export const TARGETS = ['styles', 'react', 'storybook'] as const

/** An output target of the renderers. */
export type Target = (typeof TARGETS)[number]

/** What the renderers read of a page record. */
export type RenderPage = Pick<Page, 'slug' | 'markdown' | 'data'>

/** One fixture state of a component. */
export interface Fixture {
  readonly description?: string | undefined
  readonly html: string
}

/** The sources of one page, as the module comment describes them. */
export interface PageSources {
  readonly fixtures: ReadonlyMap<string, Fixture>
  readonly examples?: ReadonlyMap<string, string> | undefined
  readonly covered?: ReadonlySet<string> | undefined
  readonly guarantees?: string | undefined
  readonly stylesPage?: string | undefined
  readonly titles?: ReadonlyMap<string, string> | undefined
  readonly cssFiles?: ReadonlyArray<string> | undefined
  readonly behaviour?: Behaviour | undefined
  readonly storybookBlocks?: string | undefined
  /** What the rules that gathered the sources found. */
  readonly problems?: Array<string> | undefined
}

/** The Storybook output of one page. */
export interface StorybookOutput {
  mdx: string
  stories: string | undefined
}

/**
 * Whether a page is for the Storybook only. A settings page documents how the
 * build configures USWDS, which is not consumer API, so the styles package and
 * the React guidance do not ship it.
 */
export const storybookOnly = (page: {
  readonly data?: Record<string, unknown> | undefined
}): boolean => page.data?.['kind'] === 'settings'

/**
 * Whether a page is a component page whose implementations are all
 * internal. Nothing of it is consumer API, so no styles page, Storybook page
 * or catalog index line is written for it.
 */
export const internalOnly: (page: ImplementationsPage) => boolean =
  isInternalOnly

/** `no-actions` to `No actions`, for a state's heading. */
export const stateTitle = (state: string): string =>
  state.charAt(0).toUpperCase() + state.slice(1).replace(/-/gu, ' ')

/**
 * `no-actions` to `NoActions`, for a story export name. A state may start
 * with a digit (`2-up`), which an identifier cannot, so such a name gets a
 * `State` prefix (`State2Up`).
 */
export const storyName = (state: string): string => {
  const name = state
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')
  return /^[0-9]/u.test(name) ? `State${name}` : name
}

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/u

/**
 * The story export name of every state, checked up front: each must be a
 * valid identifier, and no two states may turn into the same name (`foo-1`
 * and `foo1` both become `Foo1`). Throws ComponentDocsError naming the
 * states, before any file is written.
 */
export function storyNames(
  slug: string,
  states: Iterable<string>,
): Map<string, string> {
  const problems: Array<string> = []
  const byName = new Map<string, string>()
  for (const state of states) {
    const name = storyName(state)
    if (!IDENTIFIER.test(name)) {
      problems.push(
        `fixtures/${slug}/${state}.html gives the story name "${name}", which is not a valid identifier; rename the fixture`,
      )
    } else if (byName.has(name)) {
      problems.push(
        `fixtures/${slug}/${byName.get(name)}.html and ${state}.html both give the story name "${name}"; rename one`,
      )
    } else {
      byName.set(name, state)
    }
  }
  if (problems.length > 0) throw new ComponentDocsError(problems)
  return new Map([...byName].map(([name, state]) => [state, name]))
}

/**
 * A React example as readers see it: the fixture source without the `;` that
 * opens its JSX expression. Prettier writes that `;` (the repository formats
 * without semicolons, and a line starting with `<` needs one before it), but
 * an example copied on its own needs none.
 */
function shownExample(source: string) {
  return source.replace(/^;(?=<)/mu, '')
}

/** A fenced code block whose fence is longer than any backtick run inside. */
export function fence(language: string, code: string): string {
  const longest = Math.max(
    2,
    ...[...code.matchAll(/`+/gu)].map((match) => match[0].length),
  )
  const marks = '`'.repeat(longest + 1)
  return `${marks}${language}\n${code.replace(/\n+$/u, '')}\n${marks}`
}

/**
 * The page's front matter: the `yaml` node the parser finds, with the
 * offset just past the line break that follows the closing fence. Undefined
 * when the text has no front matter closed by a line break.
 */
function frontMatterOf(markdown: string) {
  const node = markdownTree(markdown).children[0]
  if (node?.type !== 'yaml') return undefined
  const end = positionOf(node).end.offset
  if (markdown[end] !== '\n') return undefined
  return { value: node.value, after: end + 1 }
}

const stripFrontMatter = (markdown: string) => {
  const front = frontMatterOf(markdown)
  return front ? markdown.slice(front.after) : markdown
}

type TreeNode = MarkdownTree['children'][number]

interface Section {
  start: TreeNode
  between: ReadonlyArray<unknown>
  end: TreeNode | undefined
}

/**
 * The `## <name>` section of a parsed page (a depth-2 heading with exactly
 * that text, to the next heading of depth 2 or less): its heading, the nodes
 * after it and the heading that ends it. Undefined when there is no such
 * section.
 */
function sectionOf(tree: MarkdownTree, name: string) {
  let found: Section | undefined
  headingRange(
    tree,
    (value, node) => node.depth === 2 && value === name,
    (start, between, end) => {
      found = { start, between, end }
    },
  )
  return found
}

type ExampleSegment = Extract<Segment, { type: 'example' | 'examples' }>

/**
 * Resolves the states a placeholder names against the sources, collecting
 * problems instead of stopping at the first.
 */
function resolveStates(
  item: ExampleSegment,
  slug: string,
  sources: PageSources,
  problems: Array<string>,
): Array<string> {
  const states =
    item.type === 'example' ? [item.state] : [...sources.fixtures.keys()]
  if (item.type === 'examples' && sources.fixtures.size === 0) {
    problems.push(
      `line ${item.line}: "<!-- examples -->" but fixtures/${slug}/ holds no fixture`,
    )
  }
  for (const state of states) {
    if (!sources.fixtures.has(state)) {
      problems.push(
        `line ${item.line}: "<!-- example: ${state} -->" names no fixture: fixtures/${slug}/${state}.html does not exist`,
      )
    }
  }
  return states.filter((state) => sources.fixtures.has(state))
}

/**
 * Every placeholder the target shows resolves, or ComponentDocsError lists
 * what does not. Each target skips the other package's blocks, which it does
 * not show; Storybook shows the styles blocks, and the React blocks when the
 * folder has React examples.
 */
function resolveAll(
  segments: ReadonlyArray<Segment>,
  slug: string,
  target: Target,
  sources: PageSources,
) {
  const problems: Array<string> = []
  const resolved = new Map<Segment, Array<string>>()
  const shows = (block: Extract<Segment, { type: 'package' }>) =>
    block.name === (target === 'storybook' ? 'styles' : target) ||
    (target === 'storybook' && block.name === 'react' && !!sources.examples)
  const visit = (items: ReadonlyArray<Segment>) => {
    for (const item of items) {
      if (item.type === 'package' && shows(item)) visit(item.segments)
      if (item.type === 'example' || item.type === 'examples') {
        resolved.set(item, resolveStates(item, slug, sources, problems))
      }
    }
  }
  visit(segments)
  // The React coverage rule runs where the sources are gathered; its problems
  // arrive in `sources.problems` and join this page's problems.
  if ((target === 'storybook' || target === 'react') && sources.examples) {
    problems.push(...(sources.problems ?? []))
  }
  if (target === 'react' && !sources.examples) {
    problems.push(
      `fixtures/${slug}/ has no .jsx React example, so "${slug}" has no React page`,
    )
  }
  if (problems.length > 0) throw new ComponentDocsError(problems)
  return resolved
}

/** The `@import` block `<!-- css-files -->` renders on the styles page. */
const cssFilesBlock = (cssFiles: ReadonlyArray<string>) =>
  [
    'To load only the CSS this component needs instead of the whole bundle, import these files in this order:',
    fence(
      'css',
      cssFiles
        .map((file) => `@import '@pathableai/styles/css/${file}';`)
        .join('\n'),
    ),
  ].join('\n\n')

/** Problems with the page's `<!-- css-files -->` placeholders (styles only). */
function cssFilesProblems(
  page: RenderPage,
  segments: ReadonlyArray<Segment>,
  sources: PageSources,
) {
  const found = segments.filter((item) => item.type === 'css-files')
  const isStatic = isStaticPublic(page, 'styles')
  const problems: Array<string> = []
  if (isStatic && found.length !== 1) {
    problems.push(
      `a static page needs exactly one "<!-- css-files -->"; found ${found.length}`,
    )
  }
  if (!isStatic && found.length > 0) {
    problems.push(
      `line ${found[0]?.line}: "<!-- css-files -->" is only for static pages`,
    )
  }
  if (found.length > 0 && !sources.cssFiles?.length) {
    problems.push(
      `line ${found[0]?.line}: "<!-- css-files -->" but no CSS module files are known for this page (it needs fixtures and a built styles package)`,
    )
  }
  return problems
}

/** The variant axes of a page, or none when the front matter has no list. */
const variantAxes = (page: {
  readonly data?: Record<string, unknown> | undefined
}): ReadonlyArray<unknown> => {
  const variants = page.data?.['variants']
  return Array.isArray(variants) ? variants : []
}

/** The values of a variant axis that has passed the variant rules. */
const valuesOf = (axis: unknown) => arrayOf(member(axis, 'values'))

/** `prop` or `value` of a variant value's React binding. */
const binding = (entry: unknown, key: 'prop' | 'value') =>
  member(member(entry, 'react'), key)

/** The lines of `<!-- variants -->` placeholders not under `## Variants`. */
function placeholdersOutsideVariants(markdown: string) {
  const tree = markdownTree(markdown)
  const inside = new Set(sectionOf(tree, 'Variants')?.between)
  return tree.children
    .filter(
      (node) =>
        node.type === 'html' &&
        /^<!--\s*variants\s*-->$/u.test(node.value.trim()) &&
        !inside.has(node),
    )
    .map((node) => positionOf(node).start.line)
}

/** Problems with the page's variant values and `<!-- variants -->` placeholders. */
function variantsProblems(page: RenderPage, segments: ReadonlyArray<Segment>) {
  const found = segments.filter((item) => item.type === 'variants')
  const isStatic = isStaticPublic(page, 'styles')
  // A React-only page may have variants; its React page shows them too.
  const showsVariants = isStatic || isReactOnly(page)
  const axes = variantAxes(page)
  const problems: Array<string> = []
  if (showsVariants && axes.length > 0 && found.length !== 1) {
    problems.push(
      `a ${isStatic ? 'static' : 'React-only'} page with variants needs exactly one "<!-- variants -->"; found ${found.length}`,
    )
  }
  if (!showsVariants && found.length > 0) {
    problems.push(
      `line ${found[0]?.line}: "<!-- variants -->" is only for static pages`,
    )
  }
  for (const line of placeholdersOutsideVariants(page.markdown)) {
    problems.push(
      `line ${line}: "<!-- variants -->" must be in the "## Variants" section`,
    )
  }
  if (showsVariants || found.length > 0) {
    for (const problem of variantProblems(page, { depth: 'render' })) {
      problems.push(`${page.slug}: ${problem.message}`)
    }
  }
  return problems
}

const escapeCell = (text: string) => text.replace(/\|/gu, '\\|')

/** The Markdown table `<!-- variants -->` renders; the react target adds a React column. */
function variantsTable(page: RenderPage, target: Target) {
  const react = target === 'react'
  // A React-only page's output prints no class: its styles implementation is
  // internal. The Storybook page shows the same table as its React page.
  if ((react || target === 'storybook') && isReactOnly(page)) {
    return reactOnlyVariantsTable(page)
  }
  const rows = variantAxes(page).flatMap((axis) =>
    valuesOf(axis).map((entry) => {
      const styles = member(entry, 'styles')
      const cell = styles === 'none' ? 'none' : `\`${textOf(styles).trim()}\``
      const reactCell = react
        ? ` ${escapeCell(`\`${binding(entry, 'prop')}="${binding(entry, 'value')}"\``)} |`
        : ''
      return `| ${member(axis, 'axis')} | \`${member(entry, 'value')}\` | ${cell} |${reactCell} ${escapeCell(textOf(member(entry, 'description')).trim())} |`
    }),
  )
  return [
    react
      ? '| Axis | Value | Class | React | What it is for |'
      : '| Axis | Value | Class | What it is for |',
    react ? '| --- | --- | --- | --- | --- |' : '| --- | --- | --- | --- |',
    ...rows,
  ].join('\n')
}

/** The variants table of a React-only page's React page: no Class column. */
function reactOnlyVariantsTable(page: RenderPage) {
  const rows = variantAxes(page).flatMap((axis) =>
    valuesOf(axis).map((entry) => {
      if (member(entry, 'react') === undefined) {
        throw new ComponentDocsError([
          `${page.slug}: variant "${member(axis, 'axis')}=${member(entry, 'value')}" has no react binding: every variant value of a React-only page needs one`,
        ])
      }
      return `| ${member(axis, 'axis')} | \`${member(entry, 'value')}\` | ${escapeCell(`\`${binding(entry, 'prop')}="${binding(entry, 'value')}"\``)} | ${escapeCell(textOf(member(entry, 'description')).trim())} |`
    }),
  )
  return [
    '| Axis | Value | React | What it is for |',
    '| --- | --- | --- | --- |',
    ...rows,
  ].join('\n')
}

/** The lines of `<!-- accessibility -->` placeholders not last in `## Guarantees`. */
function misplacedAccessibility(markdown: string) {
  const tree = markdownTree(markdown)
  const between = sectionOf(tree, 'Guarantees')?.between ?? []
  return tree.children
    .filter(
      (node) =>
        node.type === 'html' &&
        /^<!--\s*accessibility\s*-->$/u.test(node.value.trim()) &&
        node !== between.at(-1),
    )
    .map((node) => positionOf(node).start.line)
}

/** What a styles page shows where its source has the behaviour marker. */
const REACT_BEHAVIOUR_NOTE =
  'The interactive behaviour of this component is available in `@pathableai/react` only for now.'

/**
 * Problems of a page that shows a Behaviour section: it needs the behaviour
 * specification the generator read, and one marker for it to replace.
 */
function behaviourProblems(page: RenderPage, sources: PageSources) {
  const found = behaviourMarkers(page.markdown).length
  const subject = isReactOnly(page)
    ? 'a React-only page'
    : 'a page interactive in React'
  return [
    ...(sources.behaviour === undefined
      ? [
          `${page.slug}: ${subject} needs its behaviour specification (${page.slug}.feature) to render its Behaviour section, and none was read`,
        ]
      : []),
    ...(found === 1
      ? []
      : [`${subject} needs exactly one "<!-- behaviour -->"; found ${found}`]),
  ]
}

/** The page's Behaviour section, saying which implementations it is verified in. */
const behaviourSectionOf = (page: RenderPage, sources: PageSources) => {
  if (sources.behaviour === undefined) {
    throw new TypeError(`no behaviour specification was read for ${page.slug}`)
  }
  return renderBehaviour(page.slug, sources.behaviour, {
    reactOnlyVerified: notesReactBehaviour(page),
  })
}

/** Problems with the page's `<!-- accessibility -->` placeholders. */
function accessibilityProblems(
  page: RenderPage,
  segments: ReadonlyArray<Segment>,
) {
  const found = segments.filter((item) => item.type === 'accessibility')
  const enrolled = page.data['accessibility'] !== undefined
  const problems: Array<string> = []
  if (enrolled) {
    for (const problem of schemaAccessibilityProblems(page, {
      depth: 'render',
    })) {
      problems.push(problem.message)
    }
  }
  if (enrolled && found.length !== 1) {
    problems.push(
      `a page with an accessibility declaration needs exactly one "<!-- accessibility -->"; found ${found.length}`,
    )
  }
  if (!enrolled && found.length > 0) {
    problems.push(
      `line ${found[0]?.line}: "<!-- accessibility -->" is only for pages with an "accessibility" front matter declaration`,
    )
  }
  for (const line of misplacedAccessibility(page.markdown)) {
    problems.push(
      `line ${line}: "<!-- accessibility -->" must be the last block of the "## Guarantees" section`,
    )
  }
  return problems
}

/** The `## Accessibility` section: what the page claims, without how it is checked. */
function accessibilitySection(page: RenderPage) {
  const families = member(page.data['accessibility'], 'families')
  const of = (id: string, key: string) =>
    optionalMember(member(families, id), key)
  const claimed = FAMILIES.filter((family) => of(family.id, 'cases'))
  const notClaimed = FAMILIES.filter(
    (family) => of(family.id, 'not-applicable') !== undefined,
  )
  const titles = (cases: unknown) =>
    arrayOf(cases).map((state) => stateTitle(textOf(state)))
  const parts = [
    '## Accessibility',
    'Each release of this package checks these claims on the examples on this page, in Chromium only, and is not published when one fails. The claims say nothing about Firefox, Safari or other browser engines. The accessibility report attached to each release lists the results. The claims cover the examples as shown; what the application adds around them is in The consumer owns.',
    [
      '| Claim | Criterion | Examples |',
      '| --- | --- | --- |',
      ...claimed.map(
        (family) =>
          `| ${escapeCell(family.name)} | ${escapeCell(family.criteria)} | ${escapeCell(titles(of(family.id, 'cases')).join(', '))} |`,
      ),
    ].join('\n'),
  ]
  const cues = of('colour-alone', 'cues')
  if (of('colour-alone', 'cases') && cues) {
    parts.push(
      'Each state is shown by more than colour:',
      Object.entries(Object(cues))
        .map(([state, cue]) => `- ${stateTitle(state)}: ${plain(textOf(cue))}`)
        .join('\n'),
    )
  }
  if (notClaimed.length > 0) {
    parts.push(
      'Not claimed:',
      notClaimed
        .map(
          (family) =>
            `- ${family.name}: ${plain(textOf(of(family.id, 'not-applicable')))}`,
        )
        .join('\n'),
    )
  }
  return parts.join('\n\n')
}

const plain = (text: string) => text.replace(/\s+/gu, ' ').trim()

/**
 * Problems with a static page's `react` declaration. `required` is true for a
 * covered page (the React package has examples for it), which must declare
 * `react` and bind every variant value; otherwise only the shape of what the
 * page declares is checked.
 */
export function reactDeclarationProblems(
  page: Pick<Page, 'slug' | 'data'>,
  required: boolean,
): Array<string> {
  return reactProblems(page, { required }).map(
    (problem) => `${page.slug}: ${problem.message}`,
  )
}

/** One export's props table; `variantRows` adds a row per bound variant axis. */
function propsTable(props: unknown, variantRows: ReadonlyArray<string>) {
  const rows = [
    ...arrayOf(props).map(
      (prop) =>
        `| \`${textOf(member(prop, 'name')).trim()}\` | — | ${escapeCell(plain(textOf(member(prop, 'description'))))} |`,
    ),
    ...variantRows,
  ]
  return [
    '| Prop | Values | Description |',
    '| --- | --- | --- |',
    ...rows,
  ].join('\n')
}

/** The generated `## Props` section of a covered static page. */
function propsSection(page: RenderPage) {
  const declared = page.data['react']
  const variantRows: Array<string> = []
  for (const axis of variantAxes(page)) {
    const bound = valuesOf(axis).filter((entry) => member(entry, 'react'))
    if (bound.length === 0) continue
    const values = bound
      .map((entry) => `\`'${binding(entry, 'value')}'\``)
      .join(', ')
    const fallback = bound.find(
      (entry) => member(entry, 'value') === member(axis, 'default'),
    )
    const initial = fallback
      ? ` (default \`'${binding(fallback, 'value')}'\`)`
      : ''
    variantRows.push(
      `| \`${binding(bound[0], 'prop')}\` | ${escapeCell(`${values}${initial}`)} | The \`${member(axis, 'axis')}\` variant; see Variants. |`,
    )
  }
  const exported = (entry: unknown) =>
    `\`${textOf(member(entry, 'export')).trim()}\` from \`@pathableai/react\`.`
  return [
    '## Props',
    exported(declared),
    propsTable(member(declared, 'props'), variantRows),
    ...arrayOf(member(declared, 'additional-exports') ?? []).flatMap(
      (extra) => [exported(extra), propsTable(member(extra, 'props'), [])],
    ),
  ].join('\n\n')
}

const trimNewlines = (text: string) => text.replace(/^\n+|\n+$/gu, '')

/** Whether some value of some variant axis of `data` passes `test`. */
const someValue = (
  data: Record<string, unknown>,
  test: (entry: unknown) => boolean,
) =>
  variantAxes({ data }).some((axis) => {
    const values = optionalMember(axis, 'values')
    return Array.isArray(values) && values.some(test)
  })

const hasReactDeclaration = (data: Record<string, unknown>) =>
  data['react'] !== undefined ||
  someValue(data, (entry) => optionalMember(entry, 'react') !== undefined)

/** `data` with `change` applied to every variant value that is an object. */
function withValues(
  data: Record<string, unknown>,
  change: (entry: Record<string, unknown>) => Record<string, unknown>,
): Record<string, unknown> {
  const variants = data['variants']
  if (!Array.isArray(variants)) return data
  return {
    ...data,
    variants: variants.map((axis: unknown) =>
      isMapping(axis) && Array.isArray(axis['values'])
        ? {
            ...axis,
            values: axis['values'].map((entry: unknown) =>
              entry === null || typeof entry !== 'object'
                ? entry
                : change({ ...entry }),
            ),
          }
        : axis,
    ),
  }
}

/** The page's data without its React declarations. */
function withoutReactDeclarations(data: Record<string, unknown>) {
  const { react: _declared, ...rest } = data
  return withValues(rest, ({ react: _bound, ...others }) => others)
}

/** The page's data without the `accessibility` and `implementations` declarations. */
function withoutStrippedDeclarations(data: Record<string, unknown>) {
  const { accessibility: _declared, implementations: _packages, ...rest } = data
  return rest
}

/** Whether a variant value of the page declares a `styles` binding. */
const hasStylesBinding = (data: Record<string, unknown>) =>
  someValue(
    data,
    (entry) => entry !== null && typeof entry === 'object' && 'styles' in entry,
  )

/** The page's data without each variant value's `styles` binding. */
function withoutStylesBindings(data: Record<string, unknown>) {
  return withValues(data, ({ styles: _bound, ...others }) => others)
}

/**
 * The ranges of `text` (the front matter YAML) holding the declarations to
 * drop, as whole lines from the key's line to the end of its value, plus the
 * deeper-indented lines after it (comments included) and the blank lines
 * between them: the
 * top-level `react` and `accessibility` keys and each variant value's `react`
 * key, found by their YAML node ranges. A key whose value is not a block
 * collection (flow style, or a scalar) or that is not first on its line (first
 * in a list item) is left, so the caller's parse-and-compare guard rejects it.
 */
function declarationRanges(
  text: string,
  {
    dropReact,
    dropAccessibility,
    dropImplementations,
    dropStyles,
  }: Record<
    'dropReact' | 'dropAccessibility' | 'dropImplementations' | 'dropStyles',
    boolean
  >,
) {
  const root = parseDocument(text).contents
  if (!isMap(root)) return []
  const pairs: Array<Pair | undefined> = []
  // The `styles` bindings are scalars (a class or `none`); the others are blocks.
  const scalarPairs = new Set<Pair>()
  const find = (map: YAMLMap, key: string) =>
    map.items.find((pair) => isScalar(pair.key) && pair.key.value === key)
  if (dropReact) pairs.push(find(root, 'react'))
  if (dropAccessibility) pairs.push(find(root, 'accessibility'))
  if (dropImplementations) pairs.push(find(root, 'implementations'))
  if (dropReact) {
    const axes = root.get('variants', true)
    for (const axis of isSeq(axes) ? axes.items : []) {
      const values = isMap(axis) ? axis.get('values', true) : undefined
      for (const entry of isSeq(values) ? values.items : []) {
        if (isMap(entry)) pairs.push(find(entry, 'react'))
      }
    }
  }
  if (dropStyles) {
    const axes = root.get('variants', true)
    for (const axis of isSeq(axes) ? axes.items : []) {
      const values = isMap(axis) ? axis.get('values', true) : undefined
      for (const entry of isSeq(values) ? values.items : []) {
        if (!isMap(entry)) continue
        const pair = find(entry, 'styles')
        if (pair) scalarPairs.add(pair)
        pairs.push(pair)
      }
    }
  }
  const ranges: Array<[number, number]> = []
  for (const pair of pairs) {
    if (!pair) continue
    const { key, value } = pair
    const empty = isScalar(value) && value.value === null && value.source === ''
    const scalar = scalarPairs.has(pair) && isScalar(value)
    if (!empty && !scalar && !((isMap(value) || isSeq(value)) && !value.flow)) {
      continue
    }
    // A parsed key is a node with a range.
    if (!isNode(key) || !key.range) continue
    const keyStart = key.range[0]
    const lineStart = text.lastIndexOf('\n', keyStart - 1) + 1
    if (text.slice(lineStart, keyStart).trim() !== '') continue
    const valueEnd = Math.max(
      key.range[1],
      (isNode(value) ? value.range?.[1] : undefined) ?? 0,
    )
    const newline = text.indexOf('\n', valueEnd - 1)
    let end = newline === -1 ? text.length : newline + 1
    // Also drop the deeper-indented lines after the value (comments included),
    // and the blank lines between them; trailing blank lines stay.
    const depth = keyStart - lineStart
    for (let at = end; at < text.length;) {
      const stop = text.indexOf('\n', at)
      const next = stop === -1 ? text.length : stop + 1
      const line = text.slice(at, next).replace(/\n$/u, '')
      if (line.trim() !== '') {
        if (line.length - line.trimStart().length <= depth) break
        end = next
      }
      at = next
    }
    ranges.push([lineStart, end])
  }
  return ranges
}

/**
 * `text` without the ranges. A range at the end of a `text` that does not end
 * in a line break also takes the line break before it.
 */
function withoutRanges(text: string, ranges: Array<[number, number]>) {
  let result = text
  for (const [from, to] of ranges.sort((a, b) => b[0] - a[0])) {
    const atEnd = to >= result.length && !text.endsWith('\n')
    result =
      result.slice(0, atEnd && from > 0 ? from - 1 : from) + result.slice(to)
  }
  return result
}

/**
 * The Markdown text (default: the page's) without the front matter
 * declarations a target does not show. Every target drops the top-level
 * `accessibility` key (its content is rendered into the Accessibility
 * section); the styles target (`react: true`) also drops the `react` keys. A
 * page that declares none of them is returned as is. Each key is
 * found by its YAML node range and dropped as whole lines, from its line
 * through its value and the deeper-indented lines after it; the stripped front matter is
 * parsed and compared with the data minus those keys, so a form this cannot
 * strip throws ComponentDocsError.
 */
function stripDeclarations(
  page: RenderPage,
  markdown: string = page.markdown,
  { react = false, styles = false } = {},
) {
  const dropReact = react && hasReactDeclaration(page.data)
  const dropStyles = styles && hasStylesBinding(page.data)
  const dropAccessibility = page.data['accessibility'] !== undefined
  const dropImplementations = page.data['implementations'] !== undefined
  if (!dropReact && !dropStyles && !dropAccessibility && !dropImplementations) {
    return markdown
  }
  const names = [
    ...(dropReact ? ['"react"'] : []),
    ...(dropStyles ? ['"styles"'] : []),
    ...(dropAccessibility ? ['"accessibility"'] : []),
    ...(dropImplementations ? ['"implementations"'] : []),
  ].join(' and ')
  const front = frontMatterOf(markdown)
  const fail = (why: string) =>
    new ComponentDocsError([
      `${page.slug}: the page cannot drop the ${names} front matter declarations (${why}); write ${names} in block form, not in flow style and not first in a list item`,
    ])
  if (!front) throw fail('no front matter')
  const stripped = withoutRanges(
    front.value,
    declarationRanges(front.value, {
      dropReact,
      dropAccessibility,
      dropImplementations,
      dropStyles,
    }),
  )
  let parsed: unknown
  try {
    // `stripped` is bare YAML with no `---` lines, so the shared front matter
    // parser in ../markdown.ts does not apply.
    parsed = parse(stripped)
  } catch {
    throw fail('the stripped front matter does not parse')
  }
  const expected = withoutStrippedDeclarations(
    dropStyles
      ? withoutStylesBindings(
          dropReact ? withoutReactDeclarations(page.data) : page.data,
        )
      : dropReact
        ? withoutReactDeclarations(page.data)
        : page.data,
  )
  if (!isDeepStrictEqual(parsed, expected)) {
    throw fail('the stripped front matter differs from the page data')
  }
  return `---\n${stripped}\n---\n${markdown.slice(front.after)}`
}

/** The fixture of a state a placeholder resolved to. */
function fixtureOf(sources: PageSources, state: string) {
  const fixture = sources.fixtures.get(state)
  if (!fixture) throw new TypeError(`no fixture was read for "${state}"`)
  return fixture
}

/** The React example of a state. */
const exampleOf = (sources: PageSources, state: string) =>
  textOf(sources.examples?.get(state))

/** The Markdown targets: styles (HTML examples) and react (JSX examples). */
function renderMarkdown(
  page: RenderPage,
  target: 'styles' | 'react',
  sources: PageSources,
): string {
  const finish = (text: string) =>
    stripDeclarations(page, text, {
      react: target === 'styles',
      // A React-only page's styles implementation is internal: its React page
      // names no class, so the front matter drops the bindings too.
      styles: target === 'react' && isReactOnly(page),
    })
  const segments = segment(page.markdown)
  const problems = [
    ...(target === 'styles' ? cssFilesProblems(page, segments, sources) : []),
    ...variantsProblems(page, segments),
    ...accessibilityProblems(page, segments),
    ...(target === 'react' && showsReactBehaviour(page)
      ? behaviourProblems(page, sources)
      : []),
    ...(target === 'react' && sources.examples && isPublicIn(page, 'react')
      ? reactDeclarationProblems(page, true)
      : []),
  ]
  if (problems.length > 0) throw new ComponentDocsError(problems)
  if (findPlaceholders(page.markdown).placeholders.length === 0) {
    if (target === 'react') {
      // A React page made from an unconverted page would show HTML examples.
      resolveAll(segments, page.slug, target, sources)
      throw new ComponentDocsError([
        `fixtures/${page.slug}/ has React examples, so the page must take its examples from the fixtures through placeholders`,
      ])
    }
    return finish(page.markdown)
  }
  const resolved = resolveAll(segments, page.slug, target, sources)
  // A declared client-only state has no React example, so the React page
  // leaves it out.
  const omitted = new Set(target === 'react' ? clientOnlyStates(page) : [])

  const code = (state: string) =>
    target === 'react'
      ? fence('jsx', shownExample(exampleOf(sources, state)))
      : fence('html', fixtureOf(sources, state).html)

  const blocks = (items: ReadonlyArray<Segment>): Array<string> =>
    items.flatMap((item) => {
      if (item.type === 'markdown') return [trimNewlines(item.text)]
      if (item.type === 'package') {
        return item.name === target ? blocks(item.segments) : []
      }
      if (item.type === 'css-files') {
        return target === 'styles'
          ? [cssFilesBlock(sources.cssFiles ?? [])]
          : []
      }
      if (item.type === 'variants') return [variantsTable(page, target)]
      if (item.type === 'accessibility') {
        return target === 'react' ? [] : [accessibilitySection(page)]
      }
      if (item.type === 'example') {
        return omitted.has(item.state) ? [] : [code(item.state)]
      }
      return (resolved.get(item) ?? [])
        .filter((state) => !omitted.has(state))
        .flatMap((state) => {
          const { description } = fixtureOf(sources, state)
          return [
            `### ${stateTitle(state)}`,
            ...(description ? [description] : []),
            code(state),
          ]
        })
    })

  const output = `${blocks(segments).filter(Boolean).join('\n\n')}\n`
  if (target === 'react') return finish(reactPage(page, output, sources))
  return finish(
    notesReactBehaviour(page)
      ? insertBehaviour(output, REACT_BEHAVIOUR_NOTE)
      : output,
  )
}

/**
 * Inserts the shared Guarantees block at the end of the page's `## Guarantees`
 * section, before the next heading of depth 2 or less. Throws ComponentDocsError when the
 * page has no such section.
 */
function insertGuarantees(output: string, block: string) {
  const section = sectionOf(markdownTree(output), 'Guarantees')
  if (!section) {
    throw new ComponentDocsError([
      'the React page has no "## Guarantees" section to hold the React guarantees',
    ])
  }
  const at = section.end ? positionOf(section.end).start.offset : output.length
  const before = output.slice(0, at).replace(/\n+$/u, '')
  const after = output.slice(at)
  return `${before}\n\n${trimNewlines(block)}\n${after === '' ? '' : `\n${after}`}`
}

/**
 * Rewrites a relative link to another component page on a React page: it stays
 * a link when that page has a React page, and otherwise becomes the link text
 * followed by the page's path inside the styles package. Fenced code is not
 * touched.
 */
export function rewriteReactLinks(
  text: string,
  covered: ReadonlySet<string> = new Set(),
): string {
  const link = /\[([^\]]*)\]\((?:\.\/)?([a-z0-9][a-z0-9-]*)\.md(#[^)\s]*)?\)/gu
  return text
    .split(/(^```[\s\S]*?^```$)/gmu)
    .map((part, index) =>
      index % 2 === 1
        ? part
        : part.replace(
            link,
            (whole, label: string, slug: string, anchor: string = '') =>
              covered.has(slug)
                ? whole
                : `${label} (\`@pathableai/styles/components/${slug}.md${anchor}\`)`,
          ),
    )
    .join('')
}

/**
 * Inserts the generated Props section immediately before the page's
 * `## Variants` heading. Throws ComponentDocsError when the page has none.
 */
function insertProps(
  output: string,
  block: string,
  { reactOnly = false } = {},
) {
  const tree = markdownTree(output)
  // A React-only page may have no Variants: its Props go before Guarantees then.
  const section =
    sectionOf(tree, 'Variants') ??
    (reactOnly ? sectionOf(tree, 'Guarantees') : undefined)
  if (!section) {
    throw new ComponentDocsError([
      reactOnly
        ? 'the React page has no "## Variants" or "## Guarantees" heading to put the generated "## Props" section before'
        : 'the React page has no "## Variants" heading to put the generated "## Props" section before',
    ])
  }
  const at = positionOf(section.start).start.offset
  return `${output.slice(0, at)}${block}\n\n${output.slice(at)}`
}

const BEHAVIOUR_MARKER = /^<!--\s*behaviour\s*-->$/u

/** The top-level `<!-- behaviour -->` marker nodes of the Markdown `output`. */
const behaviourMarkers = (output: string) =>
  markdownTree(output).children.filter(
    (node) => node.type === 'html' && BEHAVIOUR_MARKER.test(node.value.trim()),
  )

/** Replaces the page's `<!-- behaviour -->` marker with the generated Behaviour section. */
function insertBehaviour(output: string, block: string) {
  const [marker] = behaviourMarkers(output)
  if (!marker) {
    throw new ComponentDocsError([
      'the React page has no "<!-- behaviour -->" to replace with the Behaviour section',
    ])
  }
  const { start, end } = positionOf(marker)
  return `${output.slice(0, start.offset)}${block}${output.slice(end.offset)}`
}

/**
 * The shared React guarantees for one page: a block between
 * `<!-- interactive -->` and `<!-- /interactive -->` lines is kept, without
 * the marker lines and the blank lines around them, on a page interactive in
 * React, and dropped on any other, so the list around it stays one list. A
 * marker line with no partner throws.
 */
const INTERACTIVE_BLOCK =
  /\n+<!-- interactive -->\n+([\s\S]*?)\n+<!-- \/interactive -->\n+/gu

export function guaranteesFor(
  page: ImplementationsPage,
  block: string,
): string {
  const kept = block.replace(INTERACTIVE_BLOCK, (_, inner: string) =>
    isInteractiveIn(page, 'react') ? `\n${inner}\n` : '\n',
  )
  if (/<!-- \/?interactive -->/u.test(kept)) {
    throw new ComponentDocsError([
      'the React guarantees have an "<!-- interactive -->" or "<!-- /interactive -->" line with no matching line',
    ])
  }
  return kept
}

/** The React page: Props, shared Guarantees block, links and styles-page section. */
function reactPage(page: RenderPage, output: string, sources: PageSources) {
  const reactOnly = isReactOnly(page)
  const withBehaviour = showsReactBehaviour(page)
    ? insertBehaviour(output, behaviourSectionOf(page, sources))
    : output
  const withProps =
    isPublicIn(page, 'react') && page.data['react']
      ? insertProps(withBehaviour, propsSection(page), { reactOnly })
      : withBehaviour
  const withGuarantees = insertGuarantees(
    rewriteReactLinks(withProps, sources.covered),
    guaranteesFor(page, sources.guarantees ?? ''),
  )
  // A React-only page has no styles page in the styles package to point to.
  const section = reactOnly
    ? ''
    : trimNewlines((sources.stylesPage ?? '').replaceAll('{{slug}}', page.slug))
  return section ? `${withGuarantees}\n${section}\n` : withGuarantees
}

/** A JavaScript string literal for generated code. */
const literal = (value: unknown) => JSON.stringify(value)

/**
 * The CSF file: one story per fixture, rendering its markup. It only backs
 * the previews on the component page, so it is hidden from the sidebar.
 *
 * Each story renders in a fullscreen layout inside a 1.25rem gutter. From the
 * USWDS desktop breakpoint (64em) up, pathable-form-group--error has
 * margin-left -1.25rem so its error bar hangs left of the field; the pages ask
 * consumers for at least 1.25rem of left gutter, and Storybook's default padded
 * layout (1rem) clips the bar. rem keeps the gutter growing with the reader's
 * root font size. The HTML tab keeps the bare fixture markup.
 */
function renderStories(page: RenderPage, sources: PageSources) {
  const lines = [
    `// Generated by scripts/component-docs from fixtures/${page.slug}/. Do not edit.`,
    '',
    'export default {',
    `  title: ${literal(`Component examples/${page.slug}`)},`,
    "  tags: ['!autodocs', '!dev'],",
    "  parameters: { layout: 'fullscreen' },",
    '  decorators: [',
    '    (story) => `<div style="padding: 1.25rem">${story()}</div>`,',
    '  ],',
    '}',
  ]
  const clientOnly = new Set(clientOnlyStates(page))
  for (const [state, fixture] of sources.fixtures) {
    lines.push(
      '',
      `export const ${storyName(state)} = {`,
      `  render: () => ${literal(fixture.html)},`,
      '  parameters: {',
      '    componentDocs: {',
      `      html: ${literal(fixture.html)},`,
      ...(sources.examples && !clientOnly.has(state)
        ? [`      react: ${literal(shownExample(exampleOf(sources, state)))},`]
        : []),
      '    },',
      '  },',
      '}',
    )
  }
  return `${lines.join('\n')}\n`
}

const IMPORT_STATEMENT =
  /\s*import\s*\{([^}]*)\}\s*from\s*(['"])([^'"]+)\2[ \t]*;?[ \t]*(?:\n|$)/uy

/**
 * A React example split into its named imports (module to names, in order) and
 * its JSX expression. Throws ComponentDocsError when it has no JSX after the
 * imports.
 */
function splitExample(slug: string, state: string, source: string) {
  const imports = new Map<string, Array<string>>()
  let at = 0
  for (;;) {
    IMPORT_STATEMENT.lastIndex = at
    const match = IMPORT_STATEMENT.exec(source)
    if (!match) break
    const [, specifiers = '', , module = ''] = match
    const names = imports.get(module) ?? []
    for (const name of specifiers.split(',').map((part) => part.trim())) {
      if (name && !names.includes(name)) names.push(name)
    }
    imports.set(module, names)
    at = IMPORT_STATEMENT.lastIndex
  }
  // The fixture format opens its one expression with `;`, which is not an
  // argument of `mount(`.
  const jsx = source.slice(at).trim().replace(/^;\s*/u, '')
  if (jsx === '') {
    throw new ComponentDocsError([
      `fixtures/${slug}/${state}.jsx has no JSX expression after its imports`,
    ])
  }
  return { imports, jsx }
}

/**
 * The stories file of a React-only page (`<slug>.stories.tsx`): one story per
 * named example (fixture state), named exactly after it, that renders the
 * example's JSX live with React into the element its `render` returns. The
 * code panel shows only the JSX (`componentDocs.react`). Classic JSX with a
 * `React` import, so Storybook's Vite needs no React plugin.
 */
function renderReactStories(page: RenderPage, sources: PageSources) {
  if (!sources.examples) {
    throw new ComponentDocsError([
      `${page.slug}: a React-only page needs React examples (fixtures/${page.slug}/*.jsx) for its live stories, and none was read`,
    ])
  }
  const parts = new Map<string, string>()
  const merged = new Map<string, Array<string>>()
  const clientOnly = new Set(clientOnlyStates(page))
  for (const state of sources.fixtures.keys()) {
    if (clientOnly.has(state)) continue
    const source = sources.examples.get(state)
    if (source === undefined) {
      throw new ComponentDocsError([
        `fixtures/${page.slug}/${state}.jsx does not exist: a React-only page shows every example live`,
      ])
    }
    const { imports, jsx } = splitExample(page.slug, state, source)
    parts.set(state, jsx)
    for (const [module, names] of imports) {
      const all = merged.get(module) ?? []
      for (const name of names) if (!all.includes(name)) all.push(name)
      merged.set(module, all)
    }
  }
  const lines = [
    `// Generated by scripts/component-docs from fixtures/${page.slug}/. Do not edit.`,
    '',
    "import React from 'react'",
    "import { flushSync } from 'react-dom'",
    "import { createRoot, type Root } from 'react-dom/client'",
    ...[...merged].map(
      ([module, names]) =>
        `import { ${names.join(', ')} } from ${literal(module)}`,
    ),
    '',
    '// One React root per story: mounting a story again unmounts its previous root.',
    'const roots = new Map<string, Root>()',
    '',
    '// Mounts the example with React and returns the element Storybook shows.',
    'const mount = (key: string, element: React.ReactElement) => {',
    '  roots.get(key)?.unmount()',
    "  const container = document.createElement('div')",
    '  const root = createRoot(container)',
    '  roots.set(key, root)',
    '  flushSync(() => root.render(element))',
    '  return container',
    '}',
    '',
    'export default {',
    `  title: ${literal(`Component examples/${page.slug}`)},`,
    "  tags: ['!autodocs', '!dev'],",
    "  parameters: { layout: 'fullscreen' },",
    "  excludeStories: ['examples'],",
    '  decorators: [',
    '    (story: () => Node) => {',
    "      const gutter = document.createElement('div')",
    "      gutter.style.padding = '1.25rem'",
    '      gutter.append(story())',
    '      return gutter',
    '    },',
    '  ],',
    '}',
  ]
  for (const [state, jsx] of parts) {
    lines.push(
      '',
      `export const ${storyName(state)} = {`,
      `  name: ${literal(state)},`,
      '  render: () =>',
      '    mount(',
      `      ${literal(state)},`,
      ...jsx.split('\n').map((line) => `      ${line}`.trimEnd()),
      '    ),',
      '  parameters: {',
      '    componentDocs: {',
      `      react: ${literal(shownExample(exampleOf(sources, state)))},`,
      '    },',
      '  },',
      '}',
    )
  }
  // The example elements, exported for the conformance stories
  // (`apps/storybook/conformance`), which wrap them without repeating the
  // fixtures. `excludeStories` keeps this export out of the stories.
  lines.push(
    '',
    '// The example elements by name; not a story.',
    'export const examples: Record<string, React.ReactElement> = {',
  )
  for (const [state, jsx] of parts) {
    lines.push(
      `  ${literal(state)}: (`,
      ...jsx.split('\n').map((line) => `    ${line}`.trimEnd()),
      '  ),',
    )
  }
  lines.push('}')
  return `${lines.join('\n')}\n`
}

/**
 * The Storybook sidebar section of a page, by its kind: design tokens,
 * utilities and settings have their own sections, ahead of the component
 * pages (.storybook/preview.js sorts them in that order).
 */
export const storybookSection = (kind: unknown): string => {
  switch (kind) {
    case 'token':
      return 'Design tokens'
    case 'utility':
      return 'Utilities'
    case 'settings':
      return 'Settings'
    default:
      return 'Component pages'
  }
}

/**
 * Storybook's id for a title, as its `sanitize` makes it: lower case, every
 * character that is not a letter or digit becomes a dash, dashes collapse and
 * are trimmed. `Utilities/Border` gives `utilities-border`.
 */
export const storybookId = (title: string): string =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]/gu, '-')
    .replace(/-+/gu, '-')
    .replace(/^-|-$/gu, '')

/**
 * The docs route of a page in the Storybook, as a path the docs `<a>` turns
 * into a link on the top window (`/docs/<id>` becomes `./?path=/docs/<id>`
 * with `target="_top"`, so it leaves the preview iframe).
 */
export const storybookDocsPath = (title: string): string =>
  `/docs/${storybookId(title)}--docs`

/** The sidebar title `renderMdx` gives a page. */
export const storybookTitle = (page: {
  readonly slug: string
  readonly data?: Record<string, unknown> | undefined
}): string =>
  `${storybookSection(page.data?.['kind'])}/${page.data?.['name'] ?? page.slug}`

/**
 * Rewrites a relative link to another component page (`foo.md`,
 * `./foo.md#anchor`) into that page's Storybook docs route. `titles` maps a
 * slug to its Storybook title; a link to a page with no Storybook page, or to
 * anything else, is left as written. Fenced code is not touched.
 */
export function rewritePageLinks(
  text: string,
  titles?: ReadonlyMap<string, string>,
): string {
  if (!titles || titles.size === 0) return text
  const link = /\]\((?:\.\/)?([a-z0-9][a-z0-9-]*)\.md(#[^)\s]*)?\)/gu
  return text
    .split(/(^```[\s\S]*?^```$)/gmu)
    .map((part, index) =>
      index % 2 === 1
        ? part
        : part.replace(link, (whole, slug: string, anchor: string = '') => {
            const title = titles.get(slug)
            return title === undefined
              ? whole
              : `](${storybookDocsPath(title)}${anchor})`
          }),
    )
    .join('')
}

/**
 * The one-line note of a React-only page's Storybook page: each declared
 * package, in declaration order, with its visibility and behaviour. It names
 * no class.
 */
function visibilityNote(page: RenderPage) {
  const implementations = Object(page.data['implementations'])
  const parts = Object.entries(implementations).map(([name, entry]) => {
    const visibility = member(entry, 'visibility')
    return `\`@pathableai/${name}\` is ${visibility} and ${member(entry, 'behaviour')}${
      name === 'styles' && visibility === 'internal'
        ? ', so it has no public classes'
        : ''
    }`
  })
  return `Packages: ${parts.join('; ')}.`
}

/**
 * `text` (Markdown) with the visibility note directly after the page's title
 * and the paragraph that opens it. Throws ComponentDocsError when it has none.
 */
function insertVisibilityNote(page: RenderPage, text: string) {
  const { children } = markdownTree(text)
  const title = children.findIndex(
    (node) => node.type === 'heading' && node.depth === 1,
  )
  const opening = title === -1 ? undefined : children[title + 1]
  if (opening?.type !== 'paragraph') {
    throw new ComponentDocsError([
      `${page.slug}: the Storybook page of a React-only page needs a paragraph directly after its title to put the package note after`,
    ])
  }
  const at = positionOf(opening).end.offset
  return `${text.slice(0, at)}\n\n${visibilityNote(page)}${text.slice(at)}`
}

/** The MDX page: the shared prose, with each example as a live preview. */
function renderMdx(page: RenderPage, name: unknown, sources: PageSources) {
  // Segment the whole page, so problems cite source line numbers, then drop
  // the front matter from the first segment; the page does not show it.
  const segments = segment(page.markdown)
  if (segments[0]?.type === 'markdown') {
    segments[0] = { ...segments[0], text: stripFrontMatter(segments[0].text) }
  }
  const reactOnly = isReactOnly(page)
  // A React-only page's stories are live React, so a declared client-only
  // state has none.
  const omitted = new Set(reactOnly ? clientOnlyStates(page) : [])
  const problems = [
    ...variantsProblems(page, segments),
    ...accessibilityProblems(page, segments),
    ...(showsReactBehaviour(page) ? behaviourProblems(page, sources) : []),
  ]
  if (problems.length > 0) throw new ComponentDocsError(problems)
  const resolved = resolveAll(segments, page.slug, 'storybook', sources)
  if (reactOnly && segments[0]?.type === 'markdown') {
    segments[0] = {
      ...segments[0],
      text: insertVisibilityNote(page, segments[0].text),
    }
  }

  const behaviourSection = showsReactBehaviour(page)
    ? behaviourSectionOf(page, sources)
    : undefined
  const withBehaviour = (text: string) =>
    behaviourSection === undefined
      ? text
      : text.replace(/^<!--\s*behaviour\s*-->$/mu, () => behaviourSection)
  const markdown = (text: string) =>
    trimNewlines(text)
      ? [
          `<Markdown>{${literal(rewritePageLinks(trimNewlines(withBehaviour(text)), sources.titles))}}</Markdown>`,
        ]
      : []
  // Each story is previewed once per page: a second live preview of the same
  // fixture would repeat its ids, and its ID references could resolve to the
  // first copy. A state shown again gets its code tabs only.
  const previewed = new Set<string>()
  const example = (state: string) => {
    const tabs = `<CodeTabs of={Stories.${storyName(state)}} />`
    if (previewed.has(state)) {
      return [
        ...markdown('Its live preview is shown earlier on this page.'),
        tabs,
      ]
    }
    previewed.add(state)
    return [
      `<Canvas of={Stories.${storyName(state)}} sourceState="none" />`,
      tabs,
    ]
  }

  const blocks = (items: ReadonlyArray<Segment>): Array<string> =>
    items.flatMap((item) => {
      if (item.type === 'markdown') return markdown(item.text)
      if (item.type === 'package') {
        // React blocks are shown only on a page whose folder has React examples.
        if (
          item.name !== 'styles' &&
          !(item.name === 'react' && sources.examples)
        )
          return []
        return [
          `<PackageNote name=${literal(item.name)}>`,
          ...blocks(item.segments),
          '</PackageNote>',
        ]
      }
      if (item.type === 'css-files') return []
      if (item.type === 'variants')
        return markdown(variantsTable(page, 'storybook'))
      if (item.type === 'accessibility')
        return markdown(accessibilitySection(page))
      if (item.type === 'example') {
        return omitted.has(item.state) ? [] : example(item.state)
      }
      return (resolved.get(item) ?? [])
        .filter((state) => !omitted.has(state))
        .flatMap((state) => {
          const { description } = fixtureOf(sources, state)
          return [
            ...markdown(
              [`### ${stateTitle(state)}`, description]
                .filter(Boolean)
                .join('\n\n'),
            ),
            ...example(state),
          ]
        })
    })

  // A page with no fixtures (a settings page) has no stories file and no
  // previews, so it imports only what it uses.
  const hasStories = sources.fixtures.size > 0
  return [
    `{/* Generated by scripts/component-docs from components/${page.slug}.md. Do not edit. */}`,
    '',
    hasStories
      ? "import { Canvas, Markdown, Meta } from '@storybook/addon-docs/blocks'"
      : "import { Markdown, Meta } from '@storybook/addon-docs/blocks'",
    ...(hasStories
      ? [
          `import { CodeTabs, PackageNote } from '${sources.storybookBlocks}'`,
          `import * as Stories from './${page.slug}.stories'`,
        ]
      : []),
    '',
    `<Meta title=${literal(`${storybookSection(page.data['kind'])}/${name}`)} />`,
    '',
    blocks(segments).join('\n\n'),
    '',
  ].join('\n')
}

/**
 * The fixture states a page's placeholders show on one target, by name, so
 * coverage does not depend on which states happen to share markup. Throws
 * ComponentDocsError when a placeholder does not resolve.
 */
export function shownStates(
  page: Pick<Page, 'slug' | 'markdown'>,
  target: Target,
  sources: PageSources,
): Set<string> {
  const resolved = resolveAll(
    segment(page.markdown),
    page.slug,
    target,
    sources,
  )
  return new Set([...resolved.values()].flat())
}

/**
 * Renders one page for one target. Throws ComponentDocsError on problems.
 * The storybook target writes `sources.storybookBlocks` as the docs blocks
 * import unchecked: renderTarget requires it, and a direct caller passes it.
 */
export function render(
  page: RenderPage,
  target: 'styles' | 'react',
  sources: PageSources,
): string
export function render(
  page: RenderPage,
  target: 'storybook',
  sources: PageSources,
): StorybookOutput
export function render(
  page: RenderPage,
  target: Target,
  sources: PageSources,
): string | StorybookOutput
export function render(
  page: RenderPage,
  target: Target,
  sources: PageSources,
): string | StorybookOutput {
  if (target === 'styles' || target === 'react') {
    return renderMarkdown(page, target, sources)
  }
  if (target === 'storybook') {
    storyNames(page.slug, sources.fixtures.keys())
    return {
      mdx: renderMdx(page, page.data['name'] ?? page.slug, sources),
      // A page with no fixtures has no stories file.
      stories:
        sources.fixtures.size === 0
          ? undefined
          : isReactOnly(page)
            ? renderReactStories(page, sources)
            : renderStories(page, sources),
    }
  }
  throw new Error(`unknown target "${target}"; expected ${TARGETS.join(', ')}`)
}

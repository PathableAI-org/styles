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
 * A `kind: static` page must have exactly one `<!-- css-files -->`; no other
 * kind may have one.
 * `<!-- variants -->` renders the page's Variants table on every target from
 * the `variants` front matter: one row per value with its axis, its styles
 * binding (`none` or a modifier class) and its description. A `kind: static`
 * page with variants must have exactly one, and no other page may have one.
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
 * A covered `kind: static` page declares its React side in the `react` front
 * matter (`export`, and `props`: a list of { name, description }), and every
 * variant value binds a React prop and value. The React target throws
 * ComponentDocsError for a missing or malformed declaration (see
 * reactDeclarationProblems; check-component-pages applies the shape rules to
 * an uncovered page that declares `react`), and inserts a generated `## Props`
 * section (the export, the declared props and one row per bound variant axis)
 * immediately before the page's `## Variants` heading. The props check
 * (react-props.mjs) compares the declarations with the built types.
 * An optional `react.additional-exports` list declares further exports of the
 * page (each `{ export, classes, props }`, no variant bindings; `classes` lists
 * the pathable-* classes it renders, which the class index credits to it),
 * shown after the main export's table.
 * The styles target does not show them: it removes the top-level `react` front
 * matter key and every `react` key inside a variant value (stripDeclarations),
 * line by line, so the rest of the front matter stays byte for byte, and the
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

import { fromMarkdown } from 'mdast-util-from-markdown'
import { parse } from 'yaml'

import {
  FAMILIES,
  familiesShapeError,
  familyRenderError,
} from '../../fixtures/harness/claims-declaration.mjs'
import { checkReactCoverage } from '../../fixtures/harness/react-examples.mjs'
import { ComponentDocsError, findPlaceholders, segment } from './segments.mjs'

export const TARGETS = ['styles', 'react', 'storybook']

/** `no-actions` to `No actions`, for a state's heading. */
export const stateTitle = (state) =>
  state.charAt(0).toUpperCase() + state.slice(1).replace(/-/gu, ' ')

/**
 * `no-actions` to `NoActions`, for a story export name. A state may start
 * with a digit (`2-up`), which an identifier cannot, so such a name gets a
 * `State` prefix (`State2Up`).
 */
export const storyName = (state) => {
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
export function storyNames(slug, states) {
  const problems = []
  const byName = new Map()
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

/** A fenced code block whose fence is longer than any backtick run inside. */
export function fence(language, code) {
  const longest = Math.max(
    2,
    ...[...code.matchAll(/`+/gu)].map((match) => match[0].length),
  )
  const marks = '`'.repeat(longest + 1)
  return `${marks}${language}\n${code.replace(/\n+$/u, '')}\n${marks}`
}

const FRONT_MATTER = /^---\n([\s\S]*?)\n---\n/u

const stripFrontMatter = (markdown) => markdown.replace(FRONT_MATTER, '')

/**
 * Resolves the states a placeholder names against the sources, collecting
 * problems instead of stopping at the first.
 */
function resolveStates(item, slug, sources, problems) {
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
function resolveAll(segments, slug, target, sources) {
  const problems = []
  const resolved = new Map()
  const shows = (block) =>
    block.name === (target === 'storybook' ? 'styles' : target) ||
    (target === 'storybook' && block.name === 'react' && !!sources.examples)
  const visit = (items) => {
    for (const item of items) {
      if (item.type === 'package' && shows(item)) visit(item.segments)
      if (item.type === 'example' || item.type === 'examples') {
        resolved.set(item, resolveStates(item, slug, sources, problems))
      }
    }
  }
  visit(segments)
  if (target === 'storybook' && sources.examples) {
    problems.push(
      ...checkReactCoverage(
        `fixtures/${slug}`,
        [...sources.fixtures.keys()].map((state) => `${state}.html`),
        [...sources.examples.keys()].map((state) => `${state}.jsx`),
      ),
    )
  }
  if (target === 'react') {
    if (!sources.examples) {
      problems.push(
        `fixtures/${slug}/ has no .jsx React example, so "${slug}" has no React page`,
      )
    } else {
      // A covered folder needs a React example for every fixture, shown or not.
      problems.push(
        ...checkReactCoverage(
          `fixtures/${slug}`,
          [...sources.fixtures.keys()].map((state) => `${state}.html`),
          [...sources.examples.keys()].map((state) => `${state}.jsx`),
        ),
      )
    }
  }
  if (problems.length > 0) throw new ComponentDocsError(problems)
  return resolved
}

/** The `@import` block `<!-- css-files -->` renders on the styles page. */
const cssFilesBlock = (cssFiles) =>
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
function cssFilesProblems(page, segments, sources) {
  const found = segments.filter((item) => item.type === 'css-files')
  const isStatic = page.data?.kind === 'static'
  const problems = []
  if (isStatic && found.length !== 1) {
    problems.push(
      `a kind: static page needs exactly one "<!-- css-files -->"; found ${found.length}`,
    )
  }
  if (!isStatic && found.length > 0) {
    problems.push(
      `line ${found[0].line}: "<!-- css-files -->" is only for kind: static pages`,
    )
  }
  if (found.length > 0 && !(sources.cssFiles?.length > 0)) {
    problems.push(
      `line ${found[0].line}: "<!-- css-files -->" but no CSS module files are known for this page (it needs fixtures and a built styles package)`,
    )
  }
  return problems
}

/** The variant axes of a page, or none when the front matter has no list. */
const variantAxes = (page) =>
  Array.isArray(page.data?.variants) ? page.data.variants : []

const hasText = (value) => typeof value === 'string' && value.trim() !== ''

/** The lines of `<!-- variants -->` placeholders not under `## Variants`. */
function placeholdersOutsideVariants(markdown) {
  const lines = []
  let heading
  for (const node of fromMarkdown(markdown).children) {
    if (node.type === 'heading' && node.depth === 2) {
      heading = (node.children ?? []).map((child) => child.value ?? '').join('')
    } else if (
      node.type === 'html' &&
      /^<!--\s*variants\s*-->$/u.test(node.value.trim()) &&
      heading !== 'Variants'
    ) {
      lines.push(node.position.start.line)
    }
  }
  return lines
}

/** Problems with the page's variant values and `<!-- variants -->` placeholders. */
function variantsProblems(page, segments) {
  const found = segments.filter((item) => item.type === 'variants')
  const isStatic = page.data?.kind === 'static'
  const axes = variantAxes(page)
  const problems = []
  if (isStatic && axes.length > 0 && found.length !== 1) {
    problems.push(
      `a kind: static page with variants needs exactly one "<!-- variants -->"; found ${found.length}`,
    )
  }
  if (!isStatic && found.length > 0) {
    problems.push(
      `line ${found[0].line}: "<!-- variants -->" is only for kind: static pages`,
    )
  }
  for (const line of placeholdersOutsideVariants(page.markdown)) {
    problems.push(
      `line ${line}: "<!-- variants -->" must be in the "## Variants" section`,
    )
  }
  if (isStatic || found.length > 0) {
    for (const axis of axes) {
      if (!Array.isArray(axis?.values)) {
        problems.push(
          `${page.slug}: variant axis "${axis?.axis}" has no "values" list`,
        )
        continue
      }
      for (const entry of axis.values) {
        const where = `${page.slug}: variant "${axis.axis}=${entry?.value ?? entry}"`
        if (entry === null || typeof entry !== 'object') {
          problems.push(
            `${where} must be an object with "value", "description" and "styles"`,
          )
          continue
        }
        if (!hasText(entry.description)) {
          problems.push(`${where} has no description`)
        }
        if (!hasText(entry.styles)) {
          problems.push(`${where} has no styles binding`)
        }
      }
    }
  }
  return problems
}

const escapeCell = (text) => text.replace(/\|/gu, '\\|')

/** The Markdown table `<!-- variants -->` renders; the react target adds a React column. */
function variantsTable(page, target) {
  const react = target === 'react'
  const rows = variantAxes(page).flatMap((axis) =>
    axis.values.map((entry) => {
      const binding =
        entry.styles === 'none' ? 'none' : `\`${entry.styles.trim()}\``
      const reactCell = react
        ? ` ${escapeCell(`\`${entry.react.prop}="${entry.react.value}"\``)} |`
        : ''
      return `| ${axis.axis} | \`${entry.value}\` | ${binding} |${reactCell} ${escapeCell(entry.description.trim())} |`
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

/** The lines of `<!-- accessibility -->` placeholders not last in `## Guarantees`. */
function misplacedAccessibility(markdown) {
  const lines = []
  const nodes = fromMarkdown(markdown).children
  let heading
  nodes.forEach((node, index) => {
    if (node.type === 'heading' && node.depth === 2) {
      heading = (node.children ?? []).map((child) => child.value ?? '').join('')
    }
    if (
      node.type !== 'html' ||
      !/^<!--\s*accessibility\s*-->$/u.test(node.value.trim())
    ) {
      return
    }
    const next = nodes[index + 1]
    const last = !next || (next.type === 'heading' && next.depth === 2)
    if (heading !== 'Guarantees' || !last) lines.push(node.position.start.line)
  })
  return lines
}

/** Problems with the page's `<!-- accessibility -->` placeholders. */
function accessibilityProblems(page, segments) {
  const found = segments.filter((item) => item.type === 'accessibility')
  const enrolled = page.data?.accessibility !== undefined
  const problems = []
  const shape = enrolled && familiesShapeError(page.data.accessibility)
  if (shape) problems.push(`accessibility: ${shape}`)
  else if (enrolled) {
    for (const family of FAMILIES) {
      const entry = page.data.accessibility.families[family.id]
      if (entry === undefined) continue
      const message = familyRenderError(family.id, entry, page.slug)
      if (message) {
        problems.push(`accessibility family "${family.id}": ${message}`)
      }
    }
  }
  if (enrolled && found.length !== 1) {
    problems.push(
      `a page with an accessibility declaration needs exactly one "<!-- accessibility -->"; found ${found.length}`,
    )
  }
  if (!enrolled && found.length > 0) {
    problems.push(
      `line ${found[0].line}: "<!-- accessibility -->" is only for pages with an "accessibility" front matter declaration`,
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
function accessibilitySection(page) {
  const { families } = page.data.accessibility
  const claimed = FAMILIES.filter((family) => families[family.id]?.cases)
  const notClaimed = FAMILIES.filter(
    (family) => families[family.id]?.['not-applicable'] !== undefined,
  )
  const titles = (cases) => cases.map(stateTitle)
  const parts = [
    '## Accessibility',
    'Each release of this package checks these claims on the examples on this page, in Chromium only, and is not published when one fails. The claims say nothing about Firefox, Safari or other browser engines. The accessibility report attached to each release lists the results. The claims cover the examples as shown; what the application adds around them is in The consumer owns.',
    [
      '| Claim | Criterion | Examples |',
      '| --- | --- | --- |',
      ...claimed.map(
        (family) =>
          `| ${escapeCell(family.name)} | ${escapeCell(family.criteria)} | ${escapeCell(titles(families[family.id].cases).join(', '))} |`,
      ),
    ].join('\n'),
  ]
  const cues = families['colour-alone']?.cues
  if (families['colour-alone']?.cases && cues) {
    parts.push(
      'Each state is shown by more than colour:',
      Object.entries(cues)
        .map(([state, cue]) => `- ${stateTitle(state)}: ${plain(cue)}`)
        .join('\n'),
    )
  }
  if (notClaimed.length > 0) {
    parts.push(
      'Not claimed:',
      notClaimed
        .map(
          (family) =>
            `- ${family.name}: ${plain(families[family.id]['not-applicable'])}`,
        )
        .join('\n'),
    )
  }
  return parts.join('\n\n')
}

const plain = (text) => text.replace(/\s+/gu, ' ').trim()

/**
 * Problems with a static page's `react` declaration. `required` is true for a
 * covered page (the React package has examples for it), which must declare
 * `react` and bind every variant value; otherwise only the shape of what the
 * page declares is checked.
 */
export function reactDeclarationProblems(page, required) {
  const { slug, data } = page
  const problems = []
  const declared = data?.react
  const props = []
  /** Checks one export's `export` and `props`; `label` names the field in messages. */
  const checkExport = (entry, label, names, classes = false) => {
    if (!hasText(entry.export) || !IDENTIFIER.test(entry.export.trim())) {
      problems.push(
        `${slug}: ${label}.export must be the name of the export, an identifier`,
      )
    } else if (exportNames.has(entry.export.trim())) {
      problems.push(
        `${slug}: the export "${entry.export.trim()}" is declared twice on the page`,
      )
    } else {
      exportNames.add(entry.export.trim())
    }
    if (
      classes &&
      (!Array.isArray(entry.classes) ||
        entry.classes.length === 0 ||
        !entry.classes.every(
          (name) =>
            typeof name === 'string' && /^pathable-[a-z0-9_-]+$/u.test(name),
        ))
    ) {
      problems.push(
        `${slug}: ${label}.classes must be a non-empty list of the pathable-* classes the export renders`,
      )
    }
    if (!Array.isArray(entry.props)) {
      problems.push(`${slug}: ${label}.props must be a list (it may be empty)`)
      return
    }
    const seen = new Set()
    for (const prop of entry.props) {
      const name = prop?.name
      if (!hasText(name)) {
        problems.push(`${slug}: every ${label} prop needs a non-empty "name"`)
        continue
      }
      if (!hasText(prop.description)) {
        problems.push(`${slug}: ${label} prop "${name}" has no description`)
      }
      if (seen.has(name)) {
        problems.push(`${slug}: ${label} prop "${name}" is declared twice`)
      }
      seen.add(name)
      names.push(name)
    }
  }
  const exportNames = new Set()
  if (declared === undefined) {
    if (required) {
      problems.push(
        `${slug}: the React package covers this page, so it needs a "react" front matter field with "export" and "props"`,
      )
    }
  } else if (
    declared === null ||
    typeof declared !== 'object' ||
    Array.isArray(declared)
  ) {
    problems.push(
      `${slug}: "react" must be an object with "export" and "props"`,
    )
  } else {
    checkExport(declared, 'react', props)
    const additional = declared['additional-exports']
    if (additional !== undefined) {
      if (!Array.isArray(additional)) {
        problems.push(
          `${slug}: react.additional-exports must be a list of exports, each with "export", "classes" and "props"`,
        )
      } else {
        additional.forEach((entry, index) => {
          if (
            entry === null ||
            typeof entry !== 'object' ||
            Array.isArray(entry)
          ) {
            problems.push(
              `${slug}: react.additional-exports[${index}] must be an object with "export", "classes" and "props"`,
            )
            return
          }
          checkExport(entry, `react.additional-exports[${index}]`, [], true)
        })
      }
    }
  }
  for (const axis of variantAxes(page)) {
    const byValue = new Map()
    let boundProp
    for (const entry of Array.isArray(axis?.values) ? axis.values : []) {
      if (entry === null || typeof entry !== 'object') continue
      const where = `${slug}: variant "${axis.axis}=${entry.value}"`
      if (entry.react === undefined && !required) continue
      const { prop, value } = entry.react ?? {}
      if (!hasText(prop) || !hasText(value)) {
        problems.push(
          `${where} needs a react binding with a string "prop" and "value"`,
        )
        continue
      }
      if (boundProp !== undefined && boundProp !== prop) {
        problems.push(
          `${where} binds the React prop "${prop}", but the axis's other values bind "${boundProp}"`,
        )
      }
      boundProp ??= prop
      if (byValue.has(value)) {
        problems.push(
          `${where} binds the React value "${value}", which "${axis.axis}=${byValue.get(value)}" binds too`,
        )
      }
      byValue.set(value, entry.value)
      if (props.includes(prop)) {
        problems.push(
          `${where} binds the React prop "${prop}", which react.props also declares`,
        )
      }
    }
  }
  return problems
}

/** One export's props table; `variantRows` adds a row per bound variant axis. */
function propsTable(props, variantRows) {
  const rows = [
    ...props.map(
      (prop) =>
        `| \`${prop.name.trim()}\` | — | ${escapeCell(plain(prop.description))} |`,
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
function propsSection(page) {
  const { export: name, props } = page.data.react
  const variantRows = []
  for (const axis of variantAxes(page)) {
    const bound = axis.values.filter((entry) => entry.react)
    if (bound.length === 0) continue
    const values = bound.map((entry) => `\`'${entry.react.value}'\``).join(', ')
    const fallback = bound.find((entry) => entry.value === axis.default)
    const initial = fallback ? ` (default \`'${fallback.react.value}'\`)` : ''
    variantRows.push(
      `| \`${bound[0].react.prop}\` | ${escapeCell(`${values}${initial}`)} | The \`${axis.axis}\` variant; see Variants. |`,
    )
  }
  return [
    '## Props',
    `\`${name.trim()}\` from \`@pathableai/react\`.`,
    propsTable(props, variantRows),
    ...(page.data.react['additional-exports'] ?? []).flatMap((extra) => [
      `\`${extra.export.trim()}\` from \`@pathableai/react\`.`,
      propsTable(extra.props, []),
    ]),
  ].join('\n\n')
}

const trimNewlines = (text) => text.replace(/^\n+|\n+$/gu, '')

const hasReactDeclaration = (data) =>
  data?.react !== undefined ||
  variantAxes({ data }).some(
    (axis) =>
      Array.isArray(axis?.values) &&
      axis.values.some((entry) => entry?.react !== undefined),
  )

/** The page's data without its React declarations. */
function withoutReactDeclarations(data) {
  const { react: _declared, ...rest } = data
  if (!Array.isArray(rest.variants)) return rest
  return {
    ...rest,
    variants: rest.variants.map((axis) =>
      Array.isArray(axis?.values)
        ? {
            ...axis,
            values: axis.values.map((entry) => {
              if (entry === null || typeof entry !== 'object') return entry
              const { react: _bound, ...others } = entry
              return others
            }),
          }
        : axis,
    ),
  }
}

/** The page's data without the `accessibility` declaration. */
function withoutAccessibility(data) {
  const { accessibility: _declared, ...rest } = data
  return rest
}

/**
 * The Markdown text (default: the page's) without the front matter
 * declarations a target does not show. Every target drops the top-level
 * `accessibility` key (its content is rendered into the Accessibility
 * section); the styles target (`react: true`) also drops the `react` keys. A
 * page that declares none of them is returned as is. Block-form keys are
 * dropped with their deeper-indented lines; the stripped front matter is
 * parsed and compared with the data minus those keys, so a form this cannot
 * strip throws ComponentDocsError.
 */
function stripDeclarations(
  page,
  markdown = page.markdown,
  { react = false } = {},
) {
  const dropReact = react && hasReactDeclaration(page.data)
  const dropAccessibility = page.data?.accessibility !== undefined
  if (!dropReact && !dropAccessibility) return markdown
  const names = [
    ...(dropReact ? ['"react"'] : []),
    ...(dropAccessibility ? ['"accessibility"'] : []),
  ].join(' and ')
  const match = markdown.match(FRONT_MATTER)
  const fail = (why) =>
    new ComponentDocsError([
      `${page.slug}: the page cannot drop the ${names} front matter declarations (${why}); write ${names} in block form, not in flow style and not first in a list item`,
    ])
  if (!match) throw fail('no front matter')
  const indentOf = (line) => line.length - line.trimStart().length
  const dropped = (line) =>
    (dropReact && /^\s*react:\s*(#.*)?$/u.test(line)) ||
    (dropAccessibility && /^accessibility:\s*(#.*)?$/u.test(line))
  const lines = match[1].split('\n')
  const kept = []
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    if (!dropped(line)) {
      kept.push(line)
      continue
    }
    const depth = indentOf(line)
    let next = index + 1
    for (let end = next; end < lines.length; end += 1) {
      if (lines[end].trim() === '') continue
      if (indentOf(lines[end]) <= depth) break
      next = end + 1
    }
    index = next - 1
  }
  const stripped = kept.join('\n')
  let parsed
  try {
    parsed = parse(stripped)
  } catch {
    throw fail('the stripped front matter does not parse')
  }
  const expected = withoutAccessibility(
    dropReact ? withoutReactDeclarations(page.data) : page.data,
  )
  if (!isDeepStrictEqual(parsed, expected)) {
    throw fail('the stripped front matter differs from the page data')
  }
  return `---\n${stripped}\n---\n${markdown.slice(match[0].length)}`
}

/** The Markdown targets: styles (HTML examples) and react (JSX examples). */
function renderMarkdown(source, target, sources) {
  const page = source
  const finish = (text) =>
    stripDeclarations(page, text, { react: target === 'styles' })
  const segments = segment(page.markdown)
  const problems = [
    ...(target === 'styles' ? cssFilesProblems(page, segments, sources) : []),
    ...variantsProblems(page, segments),
    ...accessibilityProblems(page, segments),
    ...(target === 'react' && sources.examples && page.data?.kind === 'static'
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

  const code = (state) =>
    target === 'react'
      ? fence('jsx', sources.examples.get(state))
      : fence('html', sources.fixtures.get(state).html)

  const blocks = (items) =>
    items.flatMap((item) => {
      if (item.type === 'markdown') return [trimNewlines(item.text)]
      if (item.type === 'package') {
        return item.name === target ? blocks(item.segments) : []
      }
      if (item.type === 'css-files') {
        return target === 'styles' ? [cssFilesBlock(sources.cssFiles)] : []
      }
      if (item.type === 'variants') return [variantsTable(page, target)]
      if (item.type === 'accessibility') {
        return target === 'react' ? [] : [accessibilitySection(page)]
      }
      if (item.type === 'example') return [code(item.state)]
      return resolved.get(item).flatMap((state) => {
        const { description } = sources.fixtures.get(state)
        return [
          `### ${stateTitle(state)}`,
          ...(description ? [description] : []),
          code(state),
        ]
      })
    })

  const output = `${blocks(segments).filter(Boolean).join('\n\n')}\n`
  return finish(target === 'react' ? reactPage(page, output, sources) : output)
}

/** Lines of Markdown with whether each is inside a fenced code block. */
function linesWithFences(text) {
  let open
  return text.split('\n').map((line) => {
    const mark = line.match(/^(`{3,})/u)?.[1]
    if (open) {
      if (mark && mark.length >= open.length && line.trim() === mark) {
        open = undefined
      }
      return { line, code: true }
    }
    if (mark) {
      open = mark
      return { line, code: true }
    }
    return { line, code: false }
  })
}

/**
 * Inserts the shared Guarantees block at the end of the page's `## Guarantees`
 * section, before the next `## ` heading. Throws ComponentDocsError when the
 * page has no such section.
 */
function insertGuarantees(output, block) {
  const lines = linesWithFences(output)
  const start = lines.findIndex(
    ({ line, code }) => !code && /^## Guarantees\s*$/u.test(line),
  )
  if (start === -1) {
    throw new ComponentDocsError([
      'the React page has no "## Guarantees" section to hold the React guarantees',
    ])
  }
  let end = lines.findIndex(
    ({ line, code }, index) => index > start && !code && /^## /u.test(line),
  )
  if (end === -1) end = lines.length
  const before = lines
    .slice(0, end)
    .map(({ line }) => line)
    .join('\n')
    .replace(/\n+$/u, '')
  const after = lines
    .slice(end)
    .map(({ line }) => line)
    .join('\n')
  return `${before}\n\n${trimNewlines(block)}\n${after === '' ? '' : `\n${after}`}`
}

/**
 * Rewrites a relative link to another component page on a React page: it stays
 * a link when that page has a React page, and otherwise becomes the link text
 * followed by the page's path inside the styles package. Fenced code is not
 * touched.
 */
export function rewriteReactLinks(text, covered = new Set()) {
  const link = /\[([^\]]*)\]\((?:\.\/)?([a-z0-9][a-z0-9-]*)\.md(#[^)\s]*)?\)/gu
  return text
    .split(/(^```[\s\S]*?^```$)/gmu)
    .map((part, index) =>
      index % 2 === 1
        ? part
        : part.replace(link, (whole, label, slug, anchor = '') =>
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
function insertProps(output, block) {
  const lines = linesWithFences(output)
  const at = lines.findIndex(
    ({ line, code }) => !code && /^## Variants\s*$/u.test(line),
  )
  if (at === -1) {
    throw new ComponentDocsError([
      'the React page has no "## Variants" heading to put the generated "## Props" section before',
    ])
  }
  const text = lines.map(({ line }) => line)
  text.splice(at, 0, ...block.split('\n'), '')
  return text.join('\n')
}

/** The React page: Props, shared Guarantees block, links and styles-page section. */
function reactPage(page, output, sources) {
  const withProps =
    page.data?.kind === 'static' && page.data.react
      ? insertProps(output, propsSection(page))
      : output
  const withGuarantees = insertGuarantees(
    rewriteReactLinks(withProps, sources.covered),
    sources.guarantees ?? '',
  )
  const section = trimNewlines(
    (sources.stylesPage ?? '').replaceAll('{{slug}}', page.slug),
  )
  return section ? `${withGuarantees}\n${section}\n` : withGuarantees
}

/** A JavaScript string literal for generated code. */
const literal = (value) => JSON.stringify(value)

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
function renderStories(page, sources) {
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
  for (const [state, fixture] of sources.fixtures) {
    lines.push(
      '',
      `export const ${storyName(state)} = {`,
      `  render: () => ${literal(fixture.html)},`,
      '  parameters: {',
      '    componentDocs: {',
      `      html: ${literal(fixture.html)},`,
      ...(sources.examples
        ? [`      react: ${literal(sources.examples.get(state))},`]
        : []),
      '    },',
      '  },',
      '}',
    )
  }
  return `${lines.join('\n')}\n`
}

/**
 * The Storybook sidebar section of a page, by its kind: design tokens,
 * utilities and settings have their own sections, ahead of the component
 * pages (.storybook/preview.js sorts them in that order).
 */
export const storybookSection = (kind) =>
  ({ token: 'Design tokens', utility: 'Utilities', settings: 'Settings' })[
    kind
  ] ?? 'Component pages'

/**
 * Storybook's id for a title, as its `sanitize` makes it: lower case, every
 * character that is not a letter or digit becomes a dash, dashes collapse and
 * are trimmed. `Utilities/Border` gives `utilities-border`.
 */
export const storybookId = (title) =>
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
export const storybookDocsPath = (title) => `/docs/${storybookId(title)}--docs`

/** The sidebar title `renderMdx` gives a page. */
export const storybookTitle = (page) =>
  `${storybookSection(page.data?.kind)}/${page.data?.name ?? page.slug}`

/**
 * Rewrites a relative link to another component page (`foo.md`,
 * `./foo.md#anchor`) into that page's Storybook docs route. `titles` maps a
 * slug to its Storybook title; a link to a page with no Storybook page, or to
 * anything else, is left as written. Fenced code is not touched.
 */
export function rewritePageLinks(text, titles) {
  if (!titles || titles.size === 0) return text
  const link = /\]\((?:\.\/)?([a-z0-9][a-z0-9-]*)\.md(#[^)\s]*)?\)/gu
  return text
    .split(/(^```[\s\S]*?^```$)/gmu)
    .map((part, index) =>
      index % 2 === 1
        ? part
        : part.replace(link, (whole, slug, anchor = '') =>
            titles.has(slug)
              ? `](${storybookDocsPath(titles.get(slug))}${anchor})`
              : whole,
          ),
    )
    .join('')
}

/** The MDX page: the shared prose, with each example as a live preview. */
function renderMdx(page, name, sources) {
  // Segment the whole page, so problems cite source line numbers, then drop
  // the front matter from the first segment; the page does not show it.
  const segments = segment(page.markdown)
  if (segments[0]?.type === 'markdown') {
    segments[0] = { ...segments[0], text: stripFrontMatter(segments[0].text) }
  }
  const problems = [
    ...variantsProblems(page, segments),
    ...accessibilityProblems(page, segments),
  ]
  if (problems.length > 0) throw new ComponentDocsError(problems)
  const resolved = resolveAll(segments, page.slug, 'storybook', sources)

  const markdown = (text) =>
    trimNewlines(text)
      ? [
          `<Markdown>{${literal(rewritePageLinks(trimNewlines(text), sources.titles))}}</Markdown>`,
        ]
      : []
  // Each story is previewed once per page: a second live preview of the same
  // fixture would repeat its ids, and its ID references could resolve to the
  // first copy. A state shown again gets its code tabs only.
  const previewed = new Set()
  const example = (state) => {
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

  const blocks = (items) =>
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
      if (item.type === 'example') return example(item.state)
      return resolved.get(item).flatMap((state) => {
        const { description } = sources.fixtures.get(state)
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
          "import { CodeTabs, PackageNote } from '../.storybook/component-docs-blocks'",
          `import * as Stories from './${page.slug}.stories'`,
        ]
      : []),
    '',
    `<Meta title=${literal(`${storybookSection(page.data?.kind)}/${name}`)} />`,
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
export function shownStates(page, target, sources) {
  const resolved = resolveAll(
    segment(page.markdown),
    page.slug,
    target,
    sources,
  )
  return new Set([...resolved.values()].flat())
}

/** Renders one page for one target. Throws ComponentDocsError on problems. */
export function render(page, target, sources) {
  if (target === 'styles' || target === 'react') {
    return renderMarkdown(page, target, sources)
  }
  if (target === 'storybook') {
    storyNames(page.slug, sources.fixtures.keys())
    return {
      mdx: renderMdx(page, page.data?.name ?? page.slug, sources),
      // A page with no fixtures has no stories file.
      stories:
        sources.fixtures.size > 0 ? renderStories(page, sources) : undefined,
    }
  }
  throw new Error(`unknown target "${target}"; expected ${TARGETS.join(', ')}`)
}

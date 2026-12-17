/**
 * The page-only rules: what a component page must satisfy by itself, decided
 * from the page record alone (its front matter and its body), with no CSS,
 * SCSS, fixture, React source, build, rendered output or git history. The
 * rules are listed in README.md, "Checking pages".
 *
 * The body rules are markdownlint custom rules, run through markdownlint's
 * library API on the text of the body, so headings, sections and code blocks
 * come from its Markdown parser. The front matter rules are the declaration
 * schema (declaration.mjs) and the claim rules, which read the YAML document
 * with its comments.
 *
 * A problem is `{ file, message }`; the caller adds whatever prefix its own
 * output carries.
 */

import { lint } from 'markdownlint/sync'

import {
  fieldsProblems,
  guaranteesProblems,
  isUswdsKind,
  reactProblems,
  variantProblems,
} from './declaration.mjs'
import { parseFrontMatterDocument } from './front-matter.mjs'
import {
  implementationOf,
  isComponentPage,
  isInteractiveAnywhere,
  isReactOnly,
  isStaticPublic,
} from './implementations.mjs'
import {
  ComponentDocsError,
  exampleSegments,
  findPlaceholders,
  segment,
  visibleMarkdown,
} from './render/segments.mjs'

export const REQUIRED_SECTIONS = [
  'When to use',
  'Example',
  'Variants',
  'Composition',
  'Guarantees',
  'The consumer owns',
]

/** The sections of a utility page, in the order the body must have them. */
export const UTILITY_SECTIONS = [
  'When to use',
  'Example',
  'Classes',
  'Variants',
  'States',
  'Guarantees',
  'The consumer owns',
]
/** The sections of a token page, in order. */
export const TOKEN_SECTIONS = [
  'When to use',
  'Example',
  'Values',
  'Utilities',
  'States',
  'Guarantees',
  'The consumer owns',
]

/** The sections of a component page that is not static and public in styles. Its examples and variants are not page content. */
export const INTERACTIVE_SECTIONS = [
  'When to use',
  'Guarantees',
  'The consumer owns',
]

/** The sections of every settings page; the first must come first on the page. */
export const SETTINGS_SECTIONS = ['Not public API']
/** The extra section of a `settings-<name>` page, which lists the values. */
export const SETTINGS_VALUES_SECTION = 'Values'

const list = (value) => (Array.isArray(value) ? value : [])

/**
 * The sections a page has (static when the kind is unknown). Only the
 * overview, slug `settings`, has no `## Values`.
 */
const sectionsOf = (page) => {
  const { kind } = page.data
  const { slug } = page
  return kind === 'settings'
    ? slug === 'settings'
      ? SETTINGS_SECTIONS
      : [...SETTINGS_SECTIONS, SETTINGS_VALUES_SECTION]
    : ({
        utility: UTILITY_SECTIONS,
        token: TOKEN_SECTIONS,
        component: isStaticPublic(page, 'styles')
          ? REQUIRED_SECTIONS
          : INTERACTIVE_SECTIONS,
      }[kind] ?? REQUIRED_SECTIONS)
}

const flat = (text) => text.replace(/\s+/gu, ' ').trim()

// ---------------------------------------------------------------------------
// Reading markdownlint's tokens
// ---------------------------------------------------------------------------

/** Every token of the trees, depth first. */
function* walk(tokens) {
  for (const token of tokens) {
    yield token
    yield* walk(token.children)
  }
}

const child = (token, type) =>
  token.children.find((candidate) => candidate.type === type)

/** The headings, in document order: `{ level, text, token }`. */
function headingsOf(tokens) {
  const headings = []
  for (const token of walk(tokens)) {
    if (token.type === 'atxHeading') {
      headings.push({
        level: child(token, 'atxHeadingSequence').text.length,
        text: (child(token, 'atxHeadingText')?.text ?? '').trim(),
        token,
      })
    } else if (token.type === 'setextHeading') {
      headings.push({
        level: child(token, 'setextHeadingLine').text.startsWith('=') ? 1 : 2,
        text: child(token, 'setextHeadingText').text.trim(),
        token,
      })
    }
  }
  return headings
}

/** The contents of every fenced code block whose language is `language`. */
function codeBlocksIn(tokens, language) {
  const blocks = []
  for (const token of walk(tokens)) {
    if (token.type !== 'codeFenced') continue
    const info = child(child(token, 'codeFencedFence'), 'codeFencedFenceInfo')
    if (info?.text.trim().split(/\s+/u)[0] === language) blocks.push(token)
  }
  return blocks
}

/** Each inline code span written outside a code block, as its text. */
function inlineCode(tokens) {
  return [...walk(tokens)]
    .filter((token) => token.type === 'codeText')
    .map((token) =>
      token.children
        .filter((part) => part.type === 'codeTextData')
        .map((part) => part.text)
        .join(''),
    )
}

// ---------------------------------------------------------------------------
// The body rules, as markdownlint custom rules
// ---------------------------------------------------------------------------

/**
 * One custom rule. `check(params)` returns the messages; each is reported as
 * the error detail.
 */
const bodyRule = (name, check) => ({
  names: [name],
  description: name,
  tags: ['component-page'],
  parser: 'micromark',
  function: (params, onError) => {
    for (const detail of check(params)) onError({ lineNumber: 1, detail })
  },
})

/** The title, and the paragraph under it, which starts with the summary. */
const titleRule = ({ data }, text) =>
  bodyRule('component-page-title', ({ parsers }) => {
    const lines = text.split(/\r\n|\r|\n/u)
    const { tokens } = parsers.micromark
    const blocks = tokens.filter(
      (token) =>
        token.type !== 'lineEnding' &&
        token.type !== 'lineEndingBlank' &&
        token.type !== 'linePrefix',
    )
    const first = blocks[0]
    const title = `# ${data.name}`
    if (
      first?.type !== 'atxHeading' ||
      lines[first.startLine - 1].trimStart() !== title ||
      lines.length <= first.startLine
    ) {
      return [`the body must start with "${title}"`]
    }
    const next = blocks[1]
    const opening = next ? lines.slice(next.startLine - 1).join('\n') : ''
    if (!flat(opening.split(/\n\s*\n/u)[0]).startsWith(flat(data.summary))) {
      return [
        'the paragraph under the title must start with the front matter summary',
      ]
    }
    return []
  })

/** The sections the kind needs, and for most kinds their order. */
const sectionsRule = (page) =>
  bodyRule('component-page-sections', ({ parsers }) => {
    const headings = headingsOf(parsers.micromark.tokens)
    const { data } = page
    const required = sectionsOf(page)
    const messages = []
    const present = new Set(headings.map((heading) => heading.text))
    for (const heading of required) {
      if (!present.has(heading))
        messages.push(`missing section "## ${heading}"`)
    }
    if (isUswdsKind(data.kind) || data.kind === 'settings') {
      // The sections of a utility, token or settings page come in a fixed order,
      // so every page reads the same way. (A static page's order is not checked.)
      const found = headings
        .filter((heading) => heading.level === 2)
        .map((heading) => heading.text)
        .filter((heading) => required.includes(heading))
      const expected = required.filter((heading) => found.includes(heading))
      if (found.join('|') !== expected.join('|')) {
        messages.push(
          `the sections must come in this order: ${required.map((heading) => `"${heading}"`).join(', ')}`,
        )
      }
    }
    if (data.kind === 'settings') {
      // The reader must learn that the settings are not API before anything else.
      const first = headings.find((heading) => heading.level === 2)?.text
      if (first !== SETTINGS_SECTIONS[0]) {
        messages.push(
          `the first section must be "## ${SETTINGS_SECTIONS[0]}", so a reader learns first that the settings are information only; found "${first ?? 'none'}"`,
        )
      }
    }
    return messages
  })

/** A utility or token page shows every fixture of its folder under `## States`. */
const statesRule = () =>
  bodyRule('component-page-states', ({ parsers }) => {
    const { tokens } = parsers.micromark
    const headings = headingsOf(tokens).filter((heading) => heading.level === 2)
    const index = headings.findIndex((heading) => heading.text === 'States')
    const from = headings[index]?.token.endLine ?? Infinity
    const until = headings[index + 1]?.token.startLine ?? Infinity
    const shown = [...walk(tokens)].some(
      (token) =>
        token.type === 'htmlFlow' &&
        token.startLine > from &&
        token.startLine < until &&
        /^<!--\s*examples\s*-->$/u.test(token.text),
    )
    return shown
      ? []
      : ['the "## States" section must hold "<!-- examples -->"']
  })

/**
 * The behaviour marker, `<!-- behaviour -->`: a page interactive in any
 * package has exactly one, inside its `## Guarantees` section, and no other
 * page has any. It is an
 * HTML comment, so no rendering shows it.
 */
const behaviourRule = (interactive) =>
  bodyRule('component-page-behaviour', ({ parsers }) => {
    const { tokens } = parsers.micromark
    const markers = [...walk(tokens)].filter(
      (token) =>
        token.type === 'htmlFlow' &&
        /^<!--\s*behaviour\s*-->$/u.test(token.text),
    )
    const found = markers.length
    if (interactive) {
      if (found !== 1) {
        return [
          `a page with an interactive implementation needs exactly one "<!-- behaviour -->"; found ${found}`,
        ]
      }
      const headings = headingsOf(tokens).filter(
        (heading) => heading.level === 2,
      )
      const index = headings.findIndex(
        (heading) => heading.text === 'Guarantees',
      )
      const from = headings[index]?.token.endLine ?? Infinity
      const until = headings[index + 1]?.token.startLine ?? Infinity
      const line = markers[0].startLine
      return line > from && line < until
        ? []
        : ['"<!-- behaviour -->" must be inside the "## Guarantees" section']
    }
    return found === 0
      ? []
      : [
          `"<!-- behaviour -->" is only for a page with an interactive implementation`,
        ]
  })

/**
 * A page has one minimal example: a literal html block, or a placeholder that
 * the build replaces with a fixture. `<!-- examples -->` lists the states and
 * is not the minimal example. `placeholders` counts the example placeholders
 * the styles page shows.
 */
const exampleCountRule = (placeholders) =>
  bodyRule('component-page-one-example', ({ parsers }) => {
    const examples =
      codeBlocksIn(parsers.micromark.tokens, 'html').length + placeholders
    return examples === 1
      ? []
      : [
          `expected one html example (a literal html block or an "<!-- example: … -->" placeholder); found ${examples}`,
        ]
  })

/** No custom property is public, so a page names none in prose. */
const customPropertyRule = () =>
  bodyRule('component-page-custom-property', ({ parsers }) => {
    const named = new Set(
      inlineCode(parsers.micromark.tokens).filter((code) =>
        /^--[a-z0-9-]+$/u.test(code),
      ),
    )
    return [...named].map(
      (token) =>
        `the page names \`${token}\`, but a page names no custom property: none is public`,
    )
  })

/**
 * A settings page shows no example: no html block, no example placeholder and
 * no package block, and it names no custom property (the settings are Sass
 * and are not part of any consumer contract).
 */
const settingsBodyRule = (placeholders) =>
  bodyRule('component-page-settings-body', ({ parsers }) => {
    const { tokens } = parsers.micromark
    const messages = []
    if (codeBlocksIn(tokens, 'html').length > 0) {
      messages.push('a settings page has no example: remove the html block')
    }
    if (placeholders > 0) {
      messages.push(
        'a settings page has no fixture or example: remove the "<!-- example -->", "<!-- examples -->" or "<!-- package -->" placeholder',
      )
    }
    for (const code of inlineCode(tokens)) {
      if (/^--[a-z0-9-]+$/u.test(code)) {
        messages.push(
          `the page names \`${code}\`, but a settings page documents Sass settings only, not custom properties`,
        )
      }
    }
    return messages
  })

/**
 * The text the styles page shows and its example count, or the problems of
 * its placeholders and package blocks when they are malformed.
 */
function stylesText(page) {
  try {
    return {
      text: visibleMarkdown(segment(page.body), 'styles'),
      examples: exampleSegments(segment(page.markdown), 'styles').filter(
        (item) => item.type === 'example',
      ).length,
    }
  } catch (error) {
    if (!(error instanceof ComponentDocsError)) throw error
    return { problems: error.problems }
  }
}

/** Runs the markdownlint rules over the body; returns the messages. */
function bodyMessages(page) {
  const { kind } = page.data
  const { text, examples, problems } = stylesText(page)
  // The body rules read the text the styles page shows, which a malformed
  // block leaves undecided: report the blocks alone.
  if (problems) return problems
  const interactive = isInteractiveAnywhere(page)
  const staticStyles = isStaticPublic(page, 'styles')
  const rules =
    kind === 'settings'
      ? [
          titleRule(page, text),
          sectionsRule(page),
          behaviourRule(interactive),
          settingsBodyRule(findPlaceholders(page.markdown).placeholders.length),
        ]
      : isComponentPage(page) && !staticStyles
        ? [
            titleRule(page, text),
            sectionsRule(page),
            behaviourRule(interactive),
            customPropertyRule(),
          ]
        : [
            titleRule(page, text),
            sectionsRule(page),
            behaviourRule(interactive),
            exampleCountRule(examples),
            customPropertyRule(),
          ]
  const run = (text, which) =>
    which.length === 0
      ? []
      : lint({
          strings: { [page.file]: text },
          customRules: which,
          // A page cannot switch its own rules off with a markdownlint comment.
          noInlineConfig: true,
          config: {
            default: false,
            ...Object.fromEntries(which.map((rule) => [rule.names[0], true])),
          },
        })[page.file].map((error) => error.errorDetail)
  // The States rule reads the page as written: the placeholder it looks for
  // is one the styles page replaces.
  return [
    ...run(text, rules),
    ...run(
      page.body,
      kind !== 'settings' && isUswdsKind(kind) ? [statesRule()] : [],
    ),
  ]
}

// ---------------------------------------------------------------------------
// The claim rules
// ---------------------------------------------------------------------------

/** Fails a claim that YAML cuts short at a ` #`, which it reads as a comment. */
function claimCommentMessages(page) {
  const guarantees = parseFrontMatterDocument(page.markdown).get(
    'guarantees',
    true,
  )
  const messages = []
  for (const item of guarantees?.items ?? []) {
    const claim = item?.get?.('claim', true)
    if (claim?.comment === undefined || claim.comment === null) continue
    messages.push(
      `guarantee "${item.get('id')}": the claim stops before " #", which YAML reads as a comment; quote the claim`,
    )
  }
  return messages
}

/**
 * Claims ship in the packed page too, so a claim names no custom property. A
 * custom property is `--x` not preceded by a word character, so a BEM
 * modifier does not match.
 */
function claimPropertyMessages(page) {
  const { guarantees } = parseFrontMatterDocument(page.markdown).toJS()
  const messages = []
  for (const guarantee of list(guarantees)) {
    const claim = typeof guarantee?.claim === 'string' ? guarantee.claim : ''
    const tokens = new Set(
      [...claim.matchAll(/(?<!\w)(--[a-z0-9-]+)/gu)].map((match) => match[1]),
    )
    for (const token of tokens) {
      messages.push(
        `guarantee "${guarantee.id}" names \`${token}\`, but a page names no custom property: none is public`,
      )
    }
  }
  return messages
}

// ---------------------------------------------------------------------------
// The exports
// ---------------------------------------------------------------------------

const withFile = (page, messages) =>
  messages.map((message) => ({ file: page.file ?? `${page.slug}.md`, message }))

/**
 * The problems of one page's front matter: the declaration schema and the
 * claim that YAML cuts short. A page with any of them has no body rules run.
 */
export function frontMatterProblems(page) {
  return withFile(page, [
    ...fieldsProblems(page).map((problem) => problem.message),
    ...(implementationOf(page, 'react') ? reactProblems(page) : []).map(
      (problem) => `${page.slug}: ${problem.message}`,
    ),
    ...guaranteesProblems(page).map((problem) => problem.message),
    ...claimCommentMessages(page),
  ])
}

/**
 * Every page-only problem of `pages` (page records, as readPages gives
 * them). A page whose front matter has problems has those reported and its
 * body rules skipped.
 */
export function pageProblems(pages) {
  return pages.flatMap((page) => {
    const gate = frontMatterProblems(page)
    if (gate.length > 0) return gate
    const { kind } = page.data
    return withFile(page, [
      ...bodyMessages(page),
      ...(kind === 'settings' ||
      (isComponentPage(page) && !isStaticPublic(page, 'styles'))
        ? []
        : claimPropertyMessages(page)),
      ...(isStaticPublic(page, 'styles') || isReactOnly(page)
        ? variantProblems(page).map((problem) => problem.message)
        : []),
    ])
  })
}

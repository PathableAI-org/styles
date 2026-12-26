/**
 * The consumer entry point: one shared source, components/entry-point.md,
 * rendered into an Agent Skill (SKILL.md) for a package. It routes a consumer
 * agent to the component, token and utility pages and states the package-wide
 * rules; it takes no examples from the fixtures, so it has no `example`,
 * `examples` or `css-files` placeholder. Pure: nothing here reads or writes
 * files.
 */

import { ComponentDocsError, segment } from './segments.mjs'

/**
 * The Agent Skill front matter of each package's entry point, and the title
 * that replaces the shared `{{title}}` token.
 */
export const ENTRY_POINT_FRONT_MATTER = {
  styles: {
    title: 'PathAble Styles',
    name: 'pathable-styles',
    description:
      'Build or revise HTML that uses the installed @pathableai/styles CSS: choose a component, token or utility page, load the CSS, and keep to the accessibility boundary and brand rules.',
  },
  react: {
    title: 'PathAble React',
    name: 'pathable-react',
    description:
      'Build or revise a server-rendered React application that uses the installed @pathableai/react: choose a component page, load the root stylesheet, keep to the Server Component and accessibility boundaries, and read the resolved @pathableai/styles guidance.',
  },
}

const TITLE_TOKEN = '{{title}}'
const VERSIONS_TOKEN = '{{react-versions}}'
const PAGES_TOKEN = '{{react-component-pages}}'
const REPORT_TOKEN = '{{accessibility-report}}'

const REPOSITORY_URL = 'https://github.com/PathableAI-org/styles'

/** The file name of the claim check's report as a release asset. */
export const REPORT_ASSET_NAME = 'accessibility-claims-report.json'

/**
 * Where a `@pathableai/styles` version's accessibility report lives: the
 * release tag and the report asset URL. Shared
 * by the entry point renderer and the release script.
 */
export function releaseLinks(version) {
  const tag = `@pathableai/styles@${version}`
  const encoded = encodeURIComponent(tag)
  return {
    tag,
    reportUrl: `${REPOSITORY_URL}/releases/download/${encoded}/${REPORT_ASSET_NAME}`,
  }
}

const trimNewlines = (text) => text.replace(/^\n+|\n+$/gu, '')

const formatVersions = (peerDependencies) => {
  const items = Object.entries(peerDependencies).map(
    ([name, range]) => `\`${name}\` \`${range}\``,
  )
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`
}

const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0)

const INDEX_PATH = 'references/component-index.md'

// An export listed for more than one page names the page in each line.
// The links are relative to the component index.
const formatPages = (componentPages) => {
  if (componentPages.length === 0) {
    return 'No component has a page in this version.'
  }
  const counts = new Map()
  for (const { export: exportName } of componentPages) {
    counts.set(exportName, (counts.get(exportName) ?? 0) + 1)
  }
  return [...componentPages]
    .sort(
      (a, b) =>
        compare(a.export, b.export) ||
        (counts.get(a.export) > 1 ? compare(a.name, b.name) : 0),
    )
    .map(({ slug, export: exportName, name }) => {
      const label =
        counts.get(exportName) > 1
          ? `\`${exportName}\` (${name})`
          : `\`${exportName}\``
      return `- [${label}](components/${slug}.md)`
    })
    .join('\n')
}

/**
 * The React component index, the page SKILL.md links to: one line for each of
 * `componentPages: [{ slug, export, name }]`, or a sentence saying there is
 * none.
 */
export function renderComponentIndex(componentPages) {
  return `# Component index\n\n[Back to SKILL.md](../SKILL.md)\n\n${formatPages(componentPages)}\n`
}

/** The problems with the `{{…}}` tokens of the rendered text for `target`. */
function tokenProblems(text, target) {
  const problems = []
  const found = text.match(/\{\{[^{}\n]*\}\}/gu) ?? []
  const known =
    target === 'react'
      ? [TITLE_TOKEN, VERSIONS_TOKEN, PAGES_TOKEN]
      : [TITLE_TOKEN, REPORT_TOKEN]
  for (const token of new Set(found)) {
    if (!known.includes(token)) {
      problems.push(`unknown token "${token}" in the ${target} entry point`)
    }
  }
  for (const token of known) {
    const count = found.filter((item) => item === token).length
    if (count !== 1) {
      problems.push(
        `the ${target} entry point must use the token "${token}" exactly once; found ${count}`,
      )
    }
  }
  return problems
}

/**
 * Renders the entry point source for `target`: the Markdown and that
 * package's blocks, under generated front matter. Throws ComponentDocsError
 * for a placeholder that takes an example, for a token problem, or when the
 * target has no entry point. The react target requires
 * `facts = { peerDependencies }` and replaces its two tokens, the component
 * pages one with a link to the component index; the styles target requires `facts = { version }`
 * and replaces `{{accessibility-report}}` with a link to that version's report.
 */
export function renderEntryPoint(markdown, target, facts) {
  const meta = Object.hasOwn(ENTRY_POINT_FRONT_MATTER, target)
    ? ENTRY_POINT_FRONT_MATTER[target]
    : undefined
  if (!meta) {
    throw new ComponentDocsError([
      `no entry point is defined for target "${target}"; expected ${Object.keys(ENTRY_POINT_FRONT_MATTER).join(', ')}`,
    ])
  }
  if (target === 'react' && !facts?.peerDependencies) {
    throw new ComponentDocsError([
      'the react entry point needs facts: { peerDependencies }',
    ])
  }
  if (target === 'styles' && !facts?.version) {
    throw new ComponentDocsError([
      'the styles entry point needs facts: { version }',
    ])
  }
  const segments = segment(markdown)
  const problems = []
  const visit = (items) => {
    for (const item of items) {
      if (item.type === 'package') visit(item.segments)
      else if (item.type !== 'markdown') {
        problems.push(
          `line ${item.line}: the entry point holds no examples: remove the "<!-- ${item.type} -->" placeholder`,
        )
      }
    }
  }
  visit(segments)
  if (problems.length > 0) throw new ComponentDocsError(problems)

  const blocks = (items) =>
    items.flatMap((item) => {
      if (item.type === 'markdown') return [trimNewlines(item.text)]
      return item.name === target ? blocks(item.segments) : []
    })
  const body = blocks(segments).filter(Boolean).join('\n\n')
  const tokens = tokenProblems(body, target)
  if (tokens.length > 0) throw new ComponentDocsError(tokens)
  // Replacer functions keep `$` in a replacement literal.
  const titled = body.replace(TITLE_TOKEN, () => meta.title)
  const text =
    target === 'react'
      ? titled
          .replace(VERSIONS_TOKEN, () => formatVersions(facts.peerDependencies))
          .replace(PAGES_TOKEN, () => `[Component index](${INDEX_PATH})`)
      : titled.replace(
          REPORT_TOKEN,
          () =>
            `[accessibility claims report for ${facts.version}](${releaseLinks(facts.version).reportUrl})`,
        )
  const frontMatter = [
    '---',
    `name: ${meta.name}`,
    `description: ${JSON.stringify(meta.description)}`,
    '---',
  ].join('\n')
  return `${frontMatter}\n\n${text}\n`
}

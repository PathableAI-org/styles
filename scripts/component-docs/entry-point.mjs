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
 * The Agent Skill front matter of each package's entry point. Only the styles
 * package has one; the React package adds its own entry when it renders this
 * source.
 */
export const ENTRY_POINT_FRONT_MATTER = {
  styles: {
    name: 'pathable-styles',
    description:
      'Build or revise HTML that uses the installed @pathableai/styles CSS: choose a component, token or utility page, load the CSS, and keep to the accessibility boundary and brand rules.',
  },
}

const trimNewlines = (text) => text.replace(/^\n+|\n+$/gu, '')

/**
 * Renders the entry point source for `target`: the Markdown and that
 * package's blocks, under generated front matter. Throws ComponentDocsError
 * for a placeholder that takes an example, or when the target has no entry
 * point.
 */
export function renderEntryPoint(markdown, target) {
  const meta = Object.hasOwn(ENTRY_POINT_FRONT_MATTER, target)
    ? ENTRY_POINT_FRONT_MATTER[target]
    : undefined
  if (!meta) {
    throw new ComponentDocsError([
      `no entry point is defined for target "${target}"; expected ${Object.keys(ENTRY_POINT_FRONT_MATTER).join(', ')}`,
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
  const frontMatter = [
    '---',
    `name: ${meta.name}`,
    `description: ${JSON.stringify(meta.description)}`,
    '---',
  ].join('\n')
  return `${[frontMatter, ...blocks(segments).filter(Boolean)].join('\n\n')}\n`
}

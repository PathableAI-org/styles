/**
 * The catalog index: one line per page, from its front matter. The styles
 * target of renderTarget writes it beside the built component pages, and it
 * ships in @pathableai/styles.
 */

import type { Page } from '../front-matter.ts'
import { isReactOnly, isStaticPublic } from '../implementations.ts'
import { textOf } from './narrow.ts'

/** The catalog index's file name, in the styles output folder. */
export const INDEX_FILE = 'index.md'
/** The consumer entry point's built name. */
export const ENTRY_POINT_OUTPUT = 'SKILL.md'

/** What the index reads of a page. */
type IndexPage = Pick<Page, 'file' | 'slug' | 'data'>

/**
 * The index sections, in order: the pages each lists and its heading. A
 * settings page is in none of them: it is for the Storybook only, and the
 * styles build does not write it (components/render/target.ts).
 */
const INDEX_GROUPS = [
  {
    heading: 'Design tokens',
    has: (page: IndexPage) => page.data['kind'] === 'token',
  },
  {
    heading: 'Utilities',
    has: (page: IndexPage) => page.data['kind'] === 'utility',
  },
  {
    heading: 'Components',
    has: (page: IndexPage) => isStaticPublic(page, 'styles'),
  },
]

const byName = (a: IndexPage, b: IndexPage) =>
  textOf(a.data['name']).localeCompare(String(b.data['name']))

/**
 * One index line. A component names its class, inside the link text so that a
 * name such as "Link" still makes descriptive link text (markdownlint MD059
 * lints this build output); a utility or token page has no class.
 */
const indexLine = ({ file, data }: IndexPage) =>
  data['styles-class']
    ? `- [${data['name']} (\`${data['styles-class']}\`)](${file}) (${data['kind']}): ${data['summary']}`
    : `- [${data['name']}](${file}) (${data['kind']}): ${data['summary']}`

/**
 * The index group of the React-only pages: components the styles package
 * documents no page for, because their styles implementation is internal. A
 * line names no class and links nothing.
 */
const REACT_ONLY_HEADING = 'Available only through @pathableai/react'

const reactOnlyLine = ({ data }: IndexPage) =>
  `- ${data['name']} (${data['kind']}): ${data['summary']} It is available only through \`@pathableai/react\`.`

/**
 * Renders the catalog index: one line per page, from its front matter,
 * grouped under Design tokens, Utilities and Components (a group with no page
 * is left out), then one group for the React-only pages.
 */
export function renderIndex(pages: ReadonlyArray<IndexPage>): string {
  const groups = INDEX_GROUPS.flatMap(({ heading, has }) => {
    const lines = pages.filter(has).sort(byName).map(indexLine)
    return lines.length > 0 ? [`## ${heading}`, '', ...lines, ''] : []
  })
  const reactOnly = pages.filter(isReactOnly).sort(byName).map(reactOnlyLine)
  if (reactOnly.length > 0) {
    groups.push(`## ${REACT_ONLY_HEADING}`, '', ...reactOnly, '')
  }

  return [
    '# Component pages',
    '',
    'Each page describes one part of the design system: a component, a family',
    'of utility classes or a group of design tokens. It says what it is for, a',
    'minimal example, its variants, the tokens or settings it uses, how to',
    'compose it, what it guarantees and what you own. What applies to every',
    'page, such as the accessibility boundary, is in [SKILL.md](SKILL.md).',
    '',
    'Every component class starts with `pathable-`. The CSS styles no USWDS',
    'component class, so markup that uses one gets no styles from',
    '@pathableai/styles: take the classes from the component page, not from',
    'the USWDS documentation.',
    '',
    'Utility and token pages describe USWDS names that carry no prefix, so',
    'they are the same in @pathableai/styles as in USWDS.',
    '',
    'Every component class the package ships appears on one of these pages.',
    'Classes for parts of a component, such as the form label, hint and error',
    'message or `pathable-sr-only`, are on the pages of the components that',
    'use them.',
    '',
    ...groups,
  ].join('\n')
}

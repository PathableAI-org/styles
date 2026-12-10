/**
 * The catalog index: the styles build writes it beside the built component
 * pages, and it ships in @pathableai/styles. Everything in
 * packages/styles/components/ is build output: it is not committed, and it
 * ships through `files` like `dist/`. The pages are read through the
 * @pathableai/component-pages reader; how to write a source page is in
 * components/README.md.
 *
 *   node scripts/component-index.mjs index   write packages/styles/components/index.md
 */

import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import { readPages } from '@pathableai/component-pages'

/** Where the styles build writes the pages and index it ships. */
export const outputDir = resolve(import.meta.dirname, '../components')
export const indexFile = 'index.md'
/** The consumer entry point's built name. */
export const entryPointOutput = 'SKILL.md'

/**
 * The index sections, in order: the page kinds each lists and its heading. A
 * settings page is in none of them: it is for the Storybook only, and the
 * styles build does not write it (scripts/component-docs/write.mjs).
 */
const INDEX_GROUPS = [
  { heading: 'Design tokens', kinds: ['token'] },
  { heading: 'Utilities', kinds: ['utility'] },
  { heading: 'Components', kinds: ['static'] },
]

/**
 * One index line. A component names its class, inside the link text so that a
 * name such as "Link" still makes descriptive link text (markdownlint MD059
 * lints this build output); a utility or token page has no class.
 */
const indexLine = ({ file, data }) =>
  data['styles-class']
    ? `- [${data.name} (\`${data['styles-class']}\`)](${file}) (${data.kind}): ${data.summary}`
    : `- [${data.name}](${file}) (${data.kind}): ${data.summary}`

/**
 * Renders the catalog index: one line per page, from its front matter,
 * grouped under Design tokens, Utilities and Components (a group with no page
 * is left out).
 */
export function renderIndex(pages) {
  const groups = INDEX_GROUPS.flatMap(({ heading, kinds }) => {
    const lines = pages
      .filter(({ data }) => kinds.includes(data.kind))
      .sort((a, b) => a.data.name.localeCompare(b.data.name))
      .map(indexLine)
    return lines.length > 0 ? [`## ${heading}`, '', ...lines, ''] : []
  })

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

async function writeIndex() {
  const pages = readPages()
  await mkdir(outputDir, { recursive: true })
  await writeFile(join(outputDir, indexFile), renderIndex(pages))
  console.log(`[component-index] Wrote ${indexFile} with ${pages.length} pages`)
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  if (process.argv[2] !== 'index') {
    console.error('Usage: component-index.mjs index')
    process.exitCode = 1
  } else {
    writeIndex().catch((error) => {
      console.error(`[component-index] ${error.message}`)
      process.exitCode = 1
    })
  }
}

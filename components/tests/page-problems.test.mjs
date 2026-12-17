import assert from 'node:assert/strict'
import test from 'node:test'

import {
  REQUIRED_SECTIONS,
  SETTINGS_SECTIONS,
  SETTINGS_VALUES_SECTION,
  TOKEN_SECTIONS,
  UTILITY_SECTIONS,
  pageProblems,
  parseFrontMatter as parsePage,
} from '../index.mjs'

const frontMatter = `---
name: Widget
slug: widget
kind: component
implementations:
  styles:
    behaviour: static
    visibility: public
  react:
    behaviour: static
    visibility: public
summary: A test widget.
styles-class: pathable-widget
variants:
  - axis: tone
    default: plain
    values:
      - value: plain
        description: Most places
        styles: none
      - value: loud
        description: Shouting
        styles: pathable-widget--loud
guarantees:
  - id: looks-right
    claim: It looks right.
  - id: is-centred
    claim: It is centred.
  - id: glows
    claim: It glows.
---
`

const body = `
# Widget

A test widget. It does little.

${REQUIRED_SECTIONS.filter((name) => name !== 'Variants')
  .map((name) => `## ${name}\n\nText.\n`)
  .join('\n')}

\`\`\`html
<span class="pathable-widget pathable-widget--loud"></span>
\`\`\`

## Variants

<!-- variants -->
`

const page = (markdown = frontMatter + body) => ({
  file: 'widget.md',
  slug: 'widget',
  markdown,
  ...parsePage(markdown),
})

/** The page-only rules, as the messages one page has. The check takes no facts. */
const checkPage = (record) =>
  pageProblems([record]).map((problem) => problem.message)
const facts = () => undefined
const utilityFacts = () => undefined

const includes = (errors, text) => errors.some((error) => error.includes(text))

const sectionsText = (names) =>
  names.map((name) => `## ${name}\n\nText.\n`).join('\n')

const utilityFront = `---
name: Spacing
slug: utilities-spacing
kind: utility
summary: Space utilities.
uswds: https://designsystem.digital.gov/utilities/spacing/
classes:
  - margin-<value>
guarantees:
  - id: margin-2
    claim: margin-2 sets margin to 1rem.
---
`
const uswdsBody = (names, example = '<span class="margin-2"></span>') => `
# Spacing

Space utilities. Used a lot.

${sectionsText(names)
  .replace('## States\n\nText.', '## States\n\n<!-- examples -->')
  .replace(
    '## Example\n\nText.',
    `## Example\n\n\`\`\`html\n${example}\n\`\`\``,
  )}`
const utility = (front = utilityFront, body = uswdsBody(UTILITY_SECTIONS)) => ({
  ...page(front + body),
  slug: front.match(/^slug: (.+)$/mu)[1],
})
const settingsFront = `---
name: Color
slug: settings-color
kind: settings
summary: The color settings.
uswds: https://designsystem.digital.gov/documentation/settings/#color-settings
---
`
const settingsBody = (
  sections = [...SETTINGS_SECTIONS, SETTINGS_VALUES_SECTION],
  extra = '',
) => `
# Color

The color settings. They are fixed at build time.

${sectionsText(sections)}
${extra}`
const settings = (
  front = settingsFront,
  body = settingsBody(),
  slug = front.match(/^slug: (.+)$/mu)[1],
) => ({ ...page(front + body), slug })

test('accepts an optional react declaration on a static page and checks its shape', () => {
  const declared = (react, binding = '') =>
    page(
      frontMatter
        .replace('variants:', `react:\n${react}variants:`)
        .replace(
          '        styles: pathable-widget--loud\n',
          `        styles: pathable-widget--loud\n${binding}`,
        ) + body,
    )
  const valid =
    '  export: Widget\n  props:\n    - name: label\n      description: The label.\n'
  assert.deepEqual(checkPage(declared(valid), facts()), [])
  assert.ok(
    includes(
      checkPage(declared('  export: Widget\n'), facts()),
      'react.props must be a list',
    ),
  )
  assert.ok(
    includes(
      checkPage(
        declared(valid, '        react:\n          prop: tone\n'),
        facts(),
      ),
      'needs a react binding',
    ),
  )
  const utility = page(
    utilityFront.replace(
      'guarantees:',
      'react:\n  export: Widget\n  props: []\nguarantees:',
    ) + uswdsBody(UTILITY_SECTIONS),
  )
  assert.ok(
    includes(
      checkPage({ ...utility, slug: 'utilities-margin' }, utilityFacts()),
      'unknown front matter field "react"',
    ),
  )
})

test('reports unknown and missing fields before anything else', () => {
  const missing = page(frontMatter.replace('kind: component\n', '') + body)
  assert.deepEqual(checkPage(missing, facts()), [
    'missing front matter field "kind"',
  ])
  const extra = page(
    frontMatter.replace('kind: component', 'kind: component\nstates: []') +
      body,
  )
  assert.deepEqual(checkPage(extra, facts()), [
    'unknown front matter field "states"',
  ])
  const behavioural = page(
    frontMatter.replace('kind: component', 'kind: behavioural') + body,
  )
  assert.ok(
    includes(
      checkPage(behavioural, facts()),
      'kind must be one of component, utility, token, settings',
    ),
  )
  for (const retired of ['static', 'interactive']) {
    const old = page(
      frontMatter.replace('kind: component', `kind: ${retired}`) + body,
    )
    assert.ok(includes(checkPage(old, facts()), 'use kind: component'), retired)
  }
})

test('a guarantee holds only id and claim', () => {
  const evidence = page(
    frontMatter.replace(
      '    claim: It looks right.\n',
      '    claim: It looks right.\n    evidence: [play widget/all-variants]\n',
    ) + body,
  )
  assert.ok(includes(checkPage(evidence, facts()), 'only "id" and "claim"'))
  const status = page(
    frontMatter.replace(
      '    claim: It glows.',
      '    status: unmet\n    claim: It glows.',
    ) + body,
  )
  assert.ok(includes(checkPage(status, facts()), 'found "status"'))
})

test('the summary must start with the front matter summary', () => {
  const summary = page(frontMatter + body.replace('A test widget. It', 'It'))
  assert.deepEqual(checkPage(summary, facts()), [
    'the paragraph under the title must start with the front matter summary',
  ])
})

test('a guarantee claim naming a custom property fails', () => {
  const claimed = (claim) =>
    checkPage(
      page(frontMatter.replace('It looks right.', claim) + body),
      facts(),
    )
  const expected = [
    'guarantee "looks-right" names `--pathable-color-text`, but a page names no custom property: none is public',
  ]
  assert.deepEqual(claimed('Text uses `--pathable-color-text`.'), expected)
  assert.deepEqual(claimed('Text uses var(--pathable-color-text).'), expected)
  assert.deepEqual(claimed('The pathable-widget--big class is wide.'), [])
})

test('a claim cut short by a YAML comment fails, and passes once quoted', () => {
  const claim = 'It is #4899e8 when active.'
  const withClaim = (text) =>
    checkPage(
      page(frontMatter.replace('It looks right.', text) + body),
      facts(),
    )
  assert.deepEqual(withClaim(claim), [
    'guarantee "looks-right": the claim stops before " #", which YAML reads as a comment; quote the claim',
  ])
  assert.deepEqual(withClaim(`'${claim}'`), [])
})

test('a utility page with no class or variants passes', () => {
  assert.deepEqual(checkPage(utility(), utilityFacts()), [])
})

test('a utility page is rejected for styles-class, variants and a missing uswds link', () => {
  const extra = utilityFront.replace(
    'classes:',
    'styles-class: pathable-widget\nvariants: []\nclasses:',
  )
  const errors = checkPage(utility(extra), utilityFacts())
  assert.ok(includes(errors, 'a utility page has no "styles-class"'))
  assert.ok(includes(errors, 'a utility page has no "variants"'))
  const bare = utilityFront.replace(/^uswds:.*\n/mu, '')
  assert.ok(
    includes(
      checkPage(utility(bare), utilityFacts()),
      'missing front matter field "uswds"',
    ),
  )
})

test('a utility page needs a non-empty classes list and a USWDS utilities link', () => {
  const empty = utilityFront.replace(
    'classes:\n  - margin-<value>',
    'classes: []',
  )
  assert.ok(
    includes(
      checkPage(utility(empty), utilityFacts()),
      'at least one class pattern',
    ),
  )
  const elsewhere = utilityFront.replace(
    'designsystem.digital.gov',
    'example.com',
  )
  assert.ok(
    includes(
      checkPage(utility(elsewhere), utilityFacts()),
      '"uswds" must be a https://designsystem.digital.gov/utilities/',
    ),
  )
  const slug = utilityFront.replace('slug: utilities-spacing', 'slug: spacing')
  assert.ok(
    includes(
      checkPage({ ...utility(slug), slug: 'spacing' }, utilityFacts()),
      'slug must start with "utilities-"',
    ),
  )
})

test('a token page has no classes field and its own sections, in order', () => {
  const front = utilityFront
    .replace(/classes:\n {2}- margin-<value>\n/u, '')
    .replace('utilities-spacing', 'tokens-spacing')
    .replace('/utilities/', '/design-tokens/')
    .replace('kind: utility', 'kind: token')
  const token = (names) => page(front + uswdsBody(names))
  const ok = { ...token(TOKEN_SECTIONS), slug: 'tokens-spacing' }
  assert.deepEqual(checkPage(ok, utilityFacts()), [])

  const swapped = [...TOKEN_SECTIONS]
  ;[swapped[2], swapped[3]] = [swapped[3], swapped[2]]
  const errors = checkPage(
    { ...token(swapped), slug: 'tokens-spacing' },
    utilityFacts(),
  )
  assert.ok(includes(errors, 'the sections must come in this order'))

  const withClasses = front.replace(
    'guarantees:',
    'classes:\n  - a\nguarantees:',
  )
  assert.ok(
    includes(
      checkPage(
        {
          ...page(withClasses + uswdsBody(TOKEN_SECTIONS)),
          slug: 'tokens-spacing',
        },
        utilityFacts(),
      ),
      'unknown front matter field "classes"',
    ),
  )
})

test("a utility page lacks the sections of the kind, and uses no other kind's", () => {
  const errors = checkPage(
    utility(utilityFront, uswdsBody(REQUIRED_SECTIONS)),
    utilityFacts(),
  )
  assert.ok(includes(errors, 'missing section "## Classes"'))
  assert.ok(includes(errors, 'missing section "## States"'))
})

test('a utility or token page has no Sass or Settings section', () => {
  assert.ok(!UTILITY_SECTIONS.includes('Sass'))
  assert.ok(!UTILITY_SECTIONS.includes('Settings'))
  assert.ok(!TOKEN_SECTIONS.includes('Sass'))
  assert.ok(!TOKEN_SECTIONS.includes('Settings'))
  assert.deepEqual(TOKEN_SECTIONS.slice(0, 4), [
    'When to use',
    'Example',
    'Values',
    'Utilities',
  ])
})

test('a settings page with the two sections, no guarantees and an anchored link passes', () => {
  assert.deepEqual(checkPage(settings(), utilityFacts()), [])
})

test('the settings overview needs only "Not public API"; a settings-<name> page also needs "Values"', () => {
  const overview = settings(
    settingsFront
      .replace('slug: settings-color', 'slug: settings')
      .replace('name: Color', 'name: Overview'),
    settingsBody(SETTINGS_SECTIONS).replace('# Color', '# Overview'),
  )
  assert.deepEqual(checkPage(overview, utilityFacts()), [])
  const noValues = settings(settingsFront, settingsBody(SETTINGS_SECTIONS))
  assert.ok(
    includes(
      checkPage(noValues, utilityFacts()),
      'missing section "## Values"',
    ),
  )
})

test('a settings page must open with "Not public API"', () => {
  const late = settings(
    settingsFront,
    settingsBody([SETTINGS_VALUES_SECTION, ...SETTINGS_SECTIONS]),
  )
  const errors = checkPage(late, utilityFacts())
  assert.ok(includes(errors, 'the first section must be "## Not public API"'))
  assert.ok(includes(errors, 'the sections must come in this order'))
})

test('a settings page takes no guarantees, classes, styles-class or variants', () => {
  const extra = settingsFront.replace(
    'uswds:',
    'styles-class: pathable-widget\nvariants: []\nclasses:\n  - a\nguarantees:\n  - id: a\n    claim: b\nuswds:',
  )
  const errors = checkPage(settings(extra), utilityFacts())
  for (const field of ['styles-class', 'variants', 'classes', 'guarantees']) {
    assert.ok(includes(errors, `a settings page has no "${field}"`), field)
  }
  const bare = settingsFront.replace(/^uswds:.*\n/mu, '')
  assert.deepEqual(checkPage(settings(bare), utilityFacts()), [])
})

test('a settings page has a settings slug and a settings link', () => {
  const elsewhere = settingsFront.replace(
    'designsystem.digital.gov/documentation/settings/',
    'designsystem.digital.gov/utilities/',
  )
  assert.ok(
    includes(
      checkPage(settings(elsewhere), utilityFacts()),
      '"uswds" must be a https://designsystem.digital.gov/documentation/settings/',
    ),
  )
  const slug = settingsFront.replace('slug: settings-color', 'slug: color')
  assert.ok(
    includes(
      checkPage(settings(slug), utilityFacts()),
      'slug must be "settings" or start with "settings-"',
    ),
  )
})

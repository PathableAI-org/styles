import { assert, it } from '@effect/vitest'

import {
  REQUIRED_SECTIONS,
  SETTINGS_SECTIONS,
  SETTINGS_VALUES_SECTION,
  TOKEN_SECTIONS,
  UTILITY_SECTIONS,
  pageProblems,
  parseFrontMatter as parsePage,
  type Page,
} from '../index.ts'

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

const page = (markdown = frontMatter + body): Page => ({
  file: 'widget.md',
  slug: 'widget',
  markdown,
  ...parsePage(markdown),
})

/** The page-only rules, as the messages one page has. The check takes no facts. */
const checkPage = (record: Page) =>
  pageProblems([record]).map((problem) => problem.message)

const includes = (errors: ReadonlyArray<string>, text: string) =>
  errors.some((error) => error.includes(text))

const sectionsText = (names: ReadonlyArray<string>) =>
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
const uswdsBody = (
  names: ReadonlyArray<string>,
  example = '<span class="margin-2"></span>',
) => `
# Spacing

Space utilities. Used a lot.

${sectionsText(names)
  .replace('## States\n\nText.', '## States\n\n<!-- examples -->')
  .replace(
    '## Example\n\nText.',
    `## Example\n\n\`\`\`html\n${example}\n\`\`\``,
  )}`
const slugOf = (front: string) => {
  const slug = front.match(/^slug: (.+)$/mu)?.[1]
  assert.ok(slug, 'the front matter has a slug')
  return slug
}
const utility = (
  front = utilityFront,
  body = uswdsBody(UTILITY_SECTIONS),
): Page => ({
  ...page(front + body),
  slug: slugOf(front),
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
  slug = slugOf(front),
): Page => ({ ...page(front + body), slug })

it('accepts an optional react declaration on a static page and checks its shape', () => {
  const declared = (react: string, binding = '') =>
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
  assert.deepStrictEqual(checkPage(declared(valid)), [])
  assert.ok(
    includes(
      checkPage(declared('  export: Widget\n')),
      'react.props must be a list',
    ),
  )
  assert.ok(
    includes(
      checkPage(declared(valid, '        react:\n          prop: tone\n')),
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
      checkPage({ ...utility, slug: 'utilities-margin' }),
      'unknown front matter field "react"',
    ),
  )
})

it('reports unknown and missing fields before anything else', () => {
  const missing = page(frontMatter.replace('kind: component\n', '') + body)
  assert.deepStrictEqual(checkPage(missing), [
    'missing front matter field "kind"',
  ])
  const extra = page(
    frontMatter.replace('kind: component', 'kind: component\nstates: []') +
      body,
  )
  assert.deepStrictEqual(checkPage(extra), [
    'unknown front matter field "states"',
  ])
  const behavioural = page(
    frontMatter.replace('kind: component', 'kind: behavioural') + body,
  )
  assert.ok(
    includes(
      checkPage(behavioural),
      'kind must be one of component, utility, token, settings',
    ),
  )
  for (const retired of ['static', 'interactive']) {
    const old = page(
      frontMatter.replace('kind: component', `kind: ${retired}`) + body,
    )
    assert.ok(includes(checkPage(old), 'use kind: component'), retired)
  }
})

it('a guarantee holds only id and claim', () => {
  const evidence = page(
    frontMatter.replace(
      '    claim: It looks right.\n',
      '    claim: It looks right.\n    evidence: [play widget/all-variants]\n',
    ) + body,
  )
  assert.ok(includes(checkPage(evidence), 'only "id" and "claim"'))
  const status = page(
    frontMatter.replace(
      '    claim: It glows.',
      '    status: unmet\n    claim: It glows.',
    ) + body,
  )
  assert.ok(includes(checkPage(status), 'found "status"'))
})

it('the summary must start with the front matter summary', () => {
  const summary = page(frontMatter + body.replace('A test widget. It', 'It'))
  assert.deepStrictEqual(checkPage(summary), [
    'the paragraph under the title must start with the front matter summary',
  ])
})

it('a guarantee claim naming a custom property fails', () => {
  const claimed = (claim: string) =>
    checkPage(page(frontMatter.replace('It looks right.', claim) + body))
  const expected = [
    'guarantee "looks-right" names `--pathable-color-text`, but a page names no custom property: none is public',
  ]
  assert.deepStrictEqual(
    claimed('Text uses `--pathable-color-text`.'),
    expected,
  )
  assert.deepStrictEqual(
    claimed('Text uses var(--pathable-color-text).'),
    expected,
  )
  assert.deepStrictEqual(claimed('The pathable-widget--big class is wide.'), [])
})

it('a claim cut short by a YAML comment fails, and passes once quoted', () => {
  const claim = 'It is #4899e8 when active.'
  const withClaim = (text: string) =>
    checkPage(page(frontMatter.replace('It looks right.', text) + body))
  assert.deepStrictEqual(withClaim(claim), [
    'guarantee "looks-right": the claim stops before " #", which YAML reads as a comment; quote the claim',
  ])
  assert.deepStrictEqual(withClaim(`'${claim}'`), [])
})

it('a utility page with no class or variants passes', () => {
  assert.deepStrictEqual(checkPage(utility()), [])
})

it('a utility page is rejected for styles-class, variants and a missing uswds link', () => {
  const extra = utilityFront.replace(
    'classes:',
    'styles-class: pathable-widget\nvariants: []\nclasses:',
  )
  const errors = checkPage(utility(extra))
  assert.ok(includes(errors, 'a utility page has no "styles-class"'))
  assert.ok(includes(errors, 'a utility page has no "variants"'))
  const bare = utilityFront.replace(/^uswds:.*\n/mu, '')
  assert.ok(
    includes(checkPage(utility(bare)), 'missing front matter field "uswds"'),
  )
})

it('a utility page needs a non-empty classes list and a USWDS utilities link', () => {
  const empty = utilityFront.replace(
    'classes:\n  - margin-<value>',
    'classes: []',
  )
  assert.ok(includes(checkPage(utility(empty)), 'at least one class pattern'))
  const elsewhere = utilityFront.replace(
    'designsystem.digital.gov',
    'example.com',
  )
  assert.ok(
    includes(
      checkPage(utility(elsewhere)),
      '"uswds" must be a https://designsystem.digital.gov/utilities/',
    ),
  )
  const slug = utilityFront.replace('slug: utilities-spacing', 'slug: spacing')
  assert.ok(
    includes(
      checkPage({ ...utility(slug), slug: 'spacing' }),
      'slug must start with "utilities-"',
    ),
  )
})

it('a token page has no classes field and its own sections, in order', () => {
  const front = utilityFront
    .replace(/classes:\n {2}- margin-<value>\n/u, '')
    .replace('utilities-spacing', 'tokens-spacing')
    .replace('/utilities/', '/design-tokens/')
    .replace('kind: utility', 'kind: token')
  const token = (names: ReadonlyArray<string>) => page(front + uswdsBody(names))
  const ok = { ...token(TOKEN_SECTIONS), slug: 'tokens-spacing' }
  assert.deepStrictEqual(checkPage(ok), [])

  const swapped = [...TOKEN_SECTIONS]
  const [values, utilities] = swapped.slice(2, 4)
  assert.ok(values && utilities)
  swapped.splice(2, 2, utilities, values)
  const errors = checkPage({ ...token(swapped), slug: 'tokens-spacing' })
  assert.ok(includes(errors, 'the sections must come in this order'))

  const withClasses = front.replace(
    'guarantees:',
    'classes:\n  - a\nguarantees:',
  )
  assert.ok(
    includes(
      checkPage({
        ...page(withClasses + uswdsBody(TOKEN_SECTIONS)),
        slug: 'tokens-spacing',
      }),
      'unknown front matter field "classes"',
    ),
  )
})

it("a utility page lacks the sections of the kind, and uses no other kind's", () => {
  const errors = checkPage(utility(utilityFront, uswdsBody(REQUIRED_SECTIONS)))
  assert.ok(includes(errors, 'missing section "## Classes"'))
  assert.ok(includes(errors, 'missing section "## States"'))
})

it('a utility or token page has no Sass or Settings section', () => {
  assert.ok(!UTILITY_SECTIONS.includes('Sass'))
  assert.ok(!UTILITY_SECTIONS.includes('Settings'))
  assert.ok(!TOKEN_SECTIONS.includes('Sass'))
  assert.ok(!TOKEN_SECTIONS.includes('Settings'))
  assert.deepStrictEqual(TOKEN_SECTIONS.slice(0, 4), [
    'When to use',
    'Example',
    'Values',
    'Utilities',
  ])
})

it('a settings page with the two sections, no guarantees and an anchored link passes', () => {
  assert.deepStrictEqual(checkPage(settings()), [])
})

it('the settings overview needs only "Not public API"; a settings-<name> page also needs "Values"', () => {
  const overview = settings(
    settingsFront
      .replace('slug: settings-color', 'slug: settings')
      .replace('name: Color', 'name: Overview'),
    settingsBody(SETTINGS_SECTIONS).replace('# Color', '# Overview'),
  )
  assert.deepStrictEqual(checkPage(overview), [])
  const noValues = settings(settingsFront, settingsBody(SETTINGS_SECTIONS))
  assert.ok(includes(checkPage(noValues), 'missing section "## Values"'))
})

it('a settings page must open with "Not public API"', () => {
  const late = settings(
    settingsFront,
    settingsBody([SETTINGS_VALUES_SECTION, ...SETTINGS_SECTIONS]),
  )
  const errors = checkPage(late)
  assert.ok(includes(errors, 'the first section must be "## Not public API"'))
  assert.ok(includes(errors, 'the sections must come in this order'))
})

it('a settings page takes no guarantees, classes, styles-class or variants', () => {
  const extra = settingsFront.replace(
    'uswds:',
    'styles-class: pathable-widget\nvariants: []\nclasses:\n  - a\nguarantees:\n  - id: a\n    claim: b\nuswds:',
  )
  const errors = checkPage(settings(extra))
  for (const field of ['styles-class', 'variants', 'classes', 'guarantees']) {
    assert.ok(includes(errors, `a settings page has no "${field}"`), field)
  }
  const bare = settingsFront.replace(/^uswds:.*\n/mu, '')
  assert.deepStrictEqual(checkPage(settings(bare)), [])
})

it('a settings page has a settings slug and a settings link', () => {
  const elsewhere = settingsFront.replace(
    'designsystem.digital.gov/documentation/settings/',
    'designsystem.digital.gov/utilities/',
  )
  assert.ok(
    includes(
      checkPage(settings(elsewhere)),
      '"uswds" must be a https://designsystem.digital.gov/documentation/settings/',
    ),
  )
  const slug = settingsFront.replace('slug: settings-color', 'slug: color')
  assert.ok(
    includes(
      checkPage(settings(slug)),
      'slug must be "settings" or start with "settings-"',
    ),
  )
})

it('a page that starts with a byte order mark fails', () => {
  const record = page()
  assert.deepStrictEqual(
    checkPage({ ...record, markdown: `\u{FEFF}${record.markdown}` }),
    ['the page starts with a byte order mark; save it without one'],
  )
})

it('a problem of the React declaration starts with the slug', () => {
  const declared = page(
    frontMatter.replace('variants:', 'react:\n  export: Widget\nvariants:') +
      body,
  )
  assert.deepStrictEqual(checkPage(declared), [
    'widget: react.props must be a list (it may be empty)',
  ])
})

it('the body must start with the title', () => {
  assert.deepStrictEqual(
    checkPage(page(frontMatter + body.replace('# Widget\n', '# Gadget\n'))),
    ['the body must start with "# Widget"'],
  )
})

it('the "## States" section of a utility page holds the examples', () => {
  const without = uswdsBody(UTILITY_SECTIONS).replace('<!-- examples -->', '')
  assert.deepStrictEqual(checkPage(utility(utilityFront, without)), [
    'the "## States" section must hold "<!-- examples -->"',
  ])
})

it('a page has exactly one html example', () => {
  const second = '\n```html\n<span></span>\n```\n'
  assert.deepStrictEqual(checkPage(page(frontMatter + body + second)), [
    'expected one html example (a literal html block or an "<!-- example: … -->" placeholder); found 2',
  ])
})

it('a page names no custom property in prose', () => {
  assert.deepStrictEqual(
    checkPage(page(`${frontMatter}${body}\nSet \`--pathable-gap\`.\n`)),
    [
      'the page names `--pathable-gap`, but a page names no custom property: none is public',
    ],
  )
})

it('a settings page has no html block, placeholder or custom property', () => {
  const withExtra = (extra: string) =>
    checkPage(settings(settingsFront, settingsBody(undefined, extra)))
  assert.deepStrictEqual(withExtra('```html\n<p></p>\n```\n'), [
    'a settings page has no example: remove the html block',
  ])
  assert.deepStrictEqual(withExtra('<!-- examples -->\n'), [
    'a settings page has no fixture or example: remove the "<!-- example -->", "<!-- examples -->" or "<!-- package -->" placeholder',
  ])
  assert.deepStrictEqual(withExtra('Set `--pathable-gap`.\n'), [
    'the page names `--pathable-gap`, but a settings page documents Sass settings only, not custom properties',
  ])
})

it('a malformed package block is reported alone, without the body rules', () => {
  const malformed = page(
    frontMatter +
      body.replace('A test widget. It', 'It') +
      '\n<!-- package: styles -->\n',
  )
  const messages = checkPage(malformed)
  assert.strictEqual(messages.length, 1)
  assert.match(
    String(messages[0]),
    /^line \d+: "<!-- package: styles -->" is never closed with "<!-- \/package -->"$/u,
  )
})

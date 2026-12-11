import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test, { after } from 'node:test'

import { stringify } from 'yaml'

import { FAMILIES } from '../../../fixtures/harness/claims-declaration.mjs'

import {
  REQUIRED_SECTIONS,
  SETTINGS_SECTIONS,
  SETTINGS_VALUES_SECTION,
  TOKEN_SECTIONS,
  UTILITY_SECTIONS,
  checkEntryPoint,
  checkExecuted,
  checkPage,
  currentRecords,
  modifiersOf,
  packageSpecifiers,
  readCss,
  readUtilityClasses,
  renderForCheck,
  renderTrace,
  resolveExport,
  undeclaredUtilityClasses,
  utilityPatterns,
  wrapperComponents,
} from './check-component-pages.mjs'
import { parseFrontMatter as parsePage } from '@pathableai/component-pages'

import { renderIndex } from './component-index.mjs'

const STORY = 'widgets-widget--all-variants'

const frontMatter = `---
name: Widget
slug: widget
kind: static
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

const css = (extra = '') =>
  readCss(`
    /* .pathable-widget--ghost is only named in this comment */
    .pathable-widget { color: red; }
    .pathable-widget--loud { font-weight: bold; }
    ${extra}
  `)

const record = (overrides = {}) => ({
  story: STORY,
  guarantees: [
    { id: 'widget/looks-right', mode: 'met' },
    { id: 'widget/is-centred', mode: 'met' },
  ],
  classes: ['pathable-widget', 'pathable-widget--loud'],
  ...overrides,
})

const facts = (overrides = {}) => ({
  css: css(),
  ...overrides,
})

const includes = (errors, text) => errors.some((error) => error.includes(text))

// --- Front matter ---------------------------------------------------------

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

test('parses front matter as YAML, CRLF and wrapped flow lists included', () => {
  // Prettier wraps a long flow list over several lines; YAML allows that.
  const wrapped = frontMatter.replace(
    '    values:\n      - value: plain\n        description: Most places\n        styles: none\n      - value: loud\n        description: Shouting\n        styles: pathable-widget--loud\n',
    '    values:\n      [\n        { value: plain, description: Most places, styles: none },\n        { value: loud, description: Shouting, styles: pathable-widget--loud },\n      ]\n',
  )
  const { data } = parsePage((wrapped + body).replace(/\n/gu, '\r\n'))
  assert.deepEqual(data.variants, [
    {
      axis: 'tone',
      default: 'plain',
      values: [
        { value: 'plain', description: 'Most places', styles: 'none' },
        {
          value: 'loud',
          description: 'Shouting',
          styles: 'pathable-widget--loud',
        },
      ],
    },
  ])
  assert.deepEqual(data.guarantees[2], {
    id: 'glows',
    claim: 'It glows.',
  })
})

test('rejects a page without a front matter mapping', () => {
  assert.throws(() => parsePage('# No front matter\n'), /front matter/u)
  assert.throws(() => parsePage('---\n- a\n---\n'), /YAML mapping/u)
})

test('reports unknown and missing fields before anything else', () => {
  const missing = page(frontMatter.replace('kind: static\n', '') + body)
  assert.deepEqual(checkPage(missing, facts()), [
    'missing front matter field "kind"',
  ])
  const extra = page(
    frontMatter.replace('kind: static', 'kind: static\nstates: []') + body,
  )
  assert.deepEqual(checkPage(extra, facts()), [
    'unknown front matter field "states"',
  ])
  const behavioural = page(frontMatter.replace('static', 'behavioural') + body)
  assert.ok(
    includes(checkPage(behavioural, facts()), 'kind must be one of static'),
  )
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

// --- Stage 1: compiled CSS ------------------------------------------------

test('a page that agrees with the compiled CSS passes stage 1', () => {
  assert.deepEqual(checkPage(page(), facts()), [])
})

test('reads classes from selectors, not from comments', () => {
  const parsed = css('.card .pathable-widget--loud:hover > .other { }')
  assert.ok(parsed.classes.has('pathable-widget--loud'))
  assert.ok(parsed.classes.has('other'))
  assert.ok(!parsed.classes.has('pathable-widget--ghost'))
  assert.deepEqual(modifiersOf(parsed, 'pathable-widget'), ['loud'])
})

test('a modifier named only in a comment does not count as defined', () => {
  const onlyComment = readCss(`
    /* .pathable-widget--loud — the loud one */
    .pathable-widget { color: red; }
  `)
  const errors = checkPage(page(), facts({ css: onlyComment }))
  assert.ok(
    includes(errors, 'no .pathable-widget--loud rule in the compiled CSS'),
  )
  assert.ok(includes(errors, 'the html example uses .pathable-widget--loud'))
})

test('reports a modifier the page leaves out, and a default with a rule', () => {
  assert.deepEqual(
    checkPage(page(), facts({ css: css('.pathable-widget--quiet { }') })),
    [
      'the compiled CSS has .pathable-widget--quiet, which no variant value binds in its styles field',
    ],
  )
  assert.ok(
    includes(
      checkPage(page(), facts({ css: css('.pathable-widget--plain { }') })),
      'the default has a .pathable-widget--plain rule',
    ),
  )
})

test('default-modifier allows a default rule and requires it', () => {
  const withField = page(
    frontMatter.replace(
      '    default: plain\n',
      '    default: plain\n    default-modifier: true\n',
    ) + body,
  )
  assert.deepEqual(
    checkPage(withField, facts({ css: css('.pathable-widget--plain { }') })),
    [],
  )
  assert.ok(
    includes(
      checkPage(page(), facts({ css: css('.pathable-widget--plain { }') })),
      'the default has a .pathable-widget--plain rule',
    ),
  )
  assert.ok(
    includes(
      checkPage(withField, facts()),
      'variant "tone=plain": default-modifier is set but there is no .pathable-widget--plain rule',
    ),
  )
  const notBoolean = page(
    frontMatter.replace(
      '    default: plain\n',
      '    default: plain\n    default-modifier: yes please\n',
    ) + body,
  )
  assert.ok(
    includes(
      checkPage(notBoolean, facts()),
      'default-modifier must be true or false',
    ),
  )
})

test('the summary must start with the front matter summary', () => {
  const summary = page(frontMatter + body.replace('A test widget. It', 'It'))
  assert.deepEqual(checkPage(summary, facts()), [
    'the paragraph under the title must start with the front matter summary',
  ])
})

test('a variant value needs a description and a styles binding', () => {
  const noDescription = page(
    frontMatter.replace('        description: Shouting\n', '') + body,
  )
  assert.deepEqual(checkPage(noDescription, facts()), [
    'variant "tone=loud": no description',
  ])

  const noBinding = page(
    frontMatter.replace('        styles: pathable-widget--loud\n', '') + body,
  )
  assert.ok(
    includes(
      checkPage(noBinding, facts()),
      'variant "tone=loud": no styles binding',
    ),
  )

  const bare = page(
    frontMatter.replace(
      /values:\n {6}- value: plain[\s\S]*?(?=guarantees)/u,
      'values: [plain, loud]\n',
    ) + body,
  )
  assert.ok(
    includes(
      checkPage(bare, facts()),
      'each value must be an object with "value", "description" and "styles"',
    ),
  )
})

test("a styles binding must be the value's own modifier class", () => {
  const other = page(
    frontMatter.replace(
      'styles: pathable-widget--loud',
      'styles: pathable-widget--quiet',
    ) + body,
  )
  assert.ok(
    includes(
      checkPage(other, facts({ css: css('.pathable-widget--quiet { }') })),
      'variant "tone=loud": the styles binding "pathable-widget--quiet" must be the value\'s own modifier class pathable-widget--loud',
    ),
  )
})

test('a styles binding may be an element modifier named for the value', () => {
  const element = page(
    frontMatter.replace(
      'styles: pathable-widget--loud',
      'styles: pathable-widget__input--loud',
    ) + body.replace('pathable-widget--loud', 'pathable-widget__input--loud'),
  )
  const withElement = readCss(
    '.pathable-widget { color: red; }\n.pathable-widget__input--loud { }',
  )
  assert.deepEqual(checkPage(element, facts({ css: withElement })), [])

  const wrongValue = page(
    frontMatter.replace(
      'styles: pathable-widget--loud',
      'styles: pathable-widget__input--quiet',
    ) + body,
  )
  assert.ok(
    includes(
      checkPage(
        wrongValue,
        facts({ css: css('.pathable-widget__input--quiet { }') }),
      ),
      'variant "tone=loud": the styles binding "pathable-widget__input--quiet" must be',
    ),
  )

  const noRule = checkPage(element, facts())
  assert.ok(
    includes(
      noRule,
      'variant "tone=loud": no .pathable-widget__input--loud rule',
    ),
  )
})

test('a styles binding must be a modifier rule in the CSS', () => {
  const errors = checkPage(
    page(),
    facts({ css: readCss('.pathable-widget { color: red; }') }),
  )
  assert.ok(
    includes(errors, 'variant "tone=loud": no .pathable-widget--loud rule'),
  )

  const foreign = page(
    frontMatter.replace(
      'styles: pathable-widget--loud',
      'styles: other--loud',
    ) + body,
  )
  assert.ok(
    includes(
      checkPage(foreign, facts()),
      "must be the value's own modifier class pathable-widget--loud",
    ),
  )
})

test('classes named in prose must exist, and no custom property is named', () => {
  const errors = checkPage(
    page(
      `${frontMatter + body}\nUse \`pathable-gadget\` and \`--gadget-colour\`.\n`,
    ),
    facts(),
  )
  assert.deepEqual(errors, [
    'the page names `pathable-gadget`, which the compiled CSS does not define',
    'the page names `--gadget-colour`, but a page names no custom property: none is public',
  ])
})

test('a static page naming a custom property in prose fails', () => {
  // The CSS rule for the page's class reads the property, and the page still
  // may not name it: no property is public, used or not.
  const reading = css('.pathable-widget { color: var(--pathable-color-text); }')
  const errors = checkPage(
    page(`${frontMatter + body}\nSet \`--pathable-color-text\`.\n`),
    facts({ css: reading }),
  )
  assert.deepEqual(errors, [
    'the page names `--pathable-color-text`, but a page names no custom property: none is public',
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

test('consumer pages must not mention usa-* classes', () => {
  const errors = checkPage(
    page(`${frontMatter + body}\nAlso usa-button.\n`),
    facts(),
  )
  assert.deepEqual(errors, [
    'consumer-facing pages must not mention usa-* classes',
  ])
})

// --- Stage 2: what ran ----------------------------------------------------

test('passes when every met guarantee ran', () => {
  assert.deepEqual(checkExecuted([page()], [record()]), [])
})

test('a guarantee no test ran is not an error', () => {
  const idle = record({
    guarantees: [{ id: 'widget/looks-right', mode: 'met' }],
  })
  assert.deepEqual(checkExecuted([page()], [idle]), [])
})

test('fails when a test that ran cites an id no page defines', () => {
  const unknown = record({
    guarantees: [
      { id: 'widget/looks-right', mode: 'met' },
      { id: 'widget/is-centred', mode: 'met' },
      { id: 'widget/is-centered', mode: 'met' },
      { id: 'gadget/x', mode: 'met' },
    ],
  })
  assert.deepEqual(checkExecuted([page()], [unknown]), [
    `story ${STORY} executed "widget/is-centered", but widget.md has no guarantee "is-centered"`,
    `story ${STORY} executed "gadget/x", but there is no component page "gadget.md"`,
  ])
})

// --- Trace, coverage, index -----------------------------------------------

test('prints which test cites each guarantee', () => {
  const cited = record({
    guarantees: [{ id: 'widget/glows', mode: 'met' }],
  })
  assert.equal(
    renderTrace([page()], [cited]),
    [
      'Widget (widget.md)',
      '  looks-right: It looks right.',
      '    (no test)',
      '  is-centred: It is centred.',
      '    (no test)',
      '  glows: It glows.',
      `    play   ${STORY}`,
    ].join('\n'),
  )
})

test('drops the record of a story the built Storybook no longer has', () => {
  const build = { storyIds: new Set([STORY]), builtAt: 100 }
  const kept = { story: STORY, guarantees: [], classes: [] }
  const removed = { story: 'widgets-widget--deleted', guarantees: [] }
  assert.deepEqual(
    currentRecords(
      [
        { record: kept, writtenAt: 200 },
        { record: removed, writtenAt: 200 },
      ],
      build,
    ),
    { records: [kept], errors: [] },
  )
})

test('rejects a record written before the Storybook was built', () => {
  const build = { storyIds: new Set([STORY]), builtAt: 100 }
  const stale = { story: STORY, guarantees: [], classes: [] }
  const { records, errors } = currentRecords(
    [{ record: stale, writtenAt: 50 }],
    build,
  )
  assert.deepEqual(records, [])
  assert.equal(errors.length, 1)
  assert.match(errors[0], /is older than the Storybook build/u)
})

test('counts only wrapper files named after a class the CSS defines', () => {
  assert.deepEqual(
    wrapperComponents(
      ['pathable-widget.scss', 'pathable-all.scss', '_index.scss'],
      css(),
    ),
    ['pathable-widget'],
  )
})

test('renders the index as one unpadded line per page', () => {
  assert.ok(
    renderIndex([page()]).includes(
      '\n- [Widget (`pathable-widget`)](widget.md) (static): A test widget.\n',
    ),
  )
})

test('the index points to SKILL.md', () => {
  const index = renderIndex([page()]).replace(/\n/g, ' ')

  assert.ok(index.includes('is in [SKILL.md](SKILL.md).'))
  assert.ok(!index.includes('does not have yet'))
})

test('the index says the CSS styles only pathable- component classes', () => {
  const index = renderIndex([page()]).replace(/\n/g, ' ')

  assert.ok(
    index.includes(
      'Every component class starts with `pathable-`. The CSS styles no USWDS component class, so markup that uses one gets no styles from @pathableai/styles',
    ),
  )
})

// --- Pages with placeholders ----------------------------------------------

const loud = '<span class="pathable-widget pathable-widget--loud"></span>\n'
const converted = (frontMatter + body).replace(
  '```html\n' + loud + '```\n',
  '<!-- css-files -->\n\n<!-- example: loud -->\n\n## States\n\n<!-- examples -->\n',
)
// The same page, declaring its React side, as a page the React package covers must.
const reactConverted = converted.replace(
  frontMatter,
  frontMatter
    .replace('variants:', 'react:\n  export: Widget\n  props: []\nvariants:')
    .replace(
      '        styles: none\n',
      '        styles: none\n        react:\n          prop: tone\n          value: plain\n',
    )
    .replace(
      '        styles: pathable-widget--loud\n',
      '        styles: pathable-widget--loud\n        react:\n          prop: tone\n          value: loud\n',
    ),
)
const sources = (overrides = {}) => ({
  fixtures: new Map([
    ['loud', { description: 'Loud.', html: loud }],
    [
      'plain',
      {
        description: undefined,
        html: '<span class="pathable-widget"></span>\n',
      },
    ],
  ]),
  cssFiles: ['base.css', 'widget.css', 'utilities.css'],
  examples: undefined,
  component: undefined,
  ...overrides,
})

test('checks a converted page with its fixtures in place', () => {
  const { page: rendered, errors } = renderForCheck(page(converted), sources())
  assert.deepEqual(errors, [])
  assert.deepEqual(checkPage(rendered, facts()), [])
})

test('checks the classes of every fixture a page shows', () => {
  const unknown = sources()
  unknown.fixtures.set('odd', {
    html: '<span class="pathable-widget--odd"></span>\n',
  })
  const { page: rendered } = renderForCheck(page(converted), unknown)
  assert.ok(
    includes(
      checkPage(rendered, facts()),
      'the html example uses .pathable-widget--odd',
    ),
  )
})

test('fails on a placeholder naming a missing fixture', () => {
  const { page: rendered, errors } = renderForCheck(
    page(converted.replace('example: loud', 'example: gone')),
    sources(),
  )
  assert.equal(rendered, undefined)
  assert.ok(includes(errors, 'fixtures/widget/gone.html does not exist'))
})

test('fails when a converted page does not show every fixture', () => {
  const { errors } = renderForCheck(
    page(converted.replace('<!-- examples -->\n', '')),
    sources(),
  )
  assert.deepEqual(errors, [
    'fixtures/widget/plain.html is not shown: add "<!-- examples -->" (or "<!-- example: plain -->")',
  ])
})

test('fails when the React package covers a page with no react declaration', () => {
  const covered = sources({
    examples: new Map([
      ['loud', '<W loud />\n'],
      ['plain', '<W />\n'],
    ]),
  })
  assert.ok(
    includes(
      renderForCheck(page(converted), covered).errors,
      'needs a "react" front matter field',
    ),
  )
  assert.deepEqual(renderForCheck(page(reactConverted), covered).errors, [])
})

test('fails when the React package covers an unconverted page', () => {
  const covered = sources({
    examples: new Map([
      ['loud', '<W loud />\n'],
      ['plain', '<W />\n'],
    ]),
  })
  assert.ok(
    includes(
      // A kind other than static, so the styles page needs no css-files.
      renderForCheck(
        page(
          frontMatter.replace('kind: static', 'kind: token') +
            body.replace('<!-- variants -->\n', ''),
        ),
        covered,
      ).errors,
      'must take its examples',
    ),
  )
})

test('fails when a covered page has a state with no React example', () => {
  const covered = sources({
    examples: new Map([['loud', '<W loud />\n']]),
  })
  assert.ok(
    includes(
      renderForCheck(page(reactConverted), covered).errors,
      'fixtures/widget/plain.html: no plain.jsx React example',
    ),
  )
})

test('counts an example placeholder as the one html example', () => {
  const two = converted.replace('<!-- examples -->', '<!-- example: plain -->')
  const { page: rendered } = renderForCheck(page(two), sources())
  assert.ok(includes(checkPage(rendered, facts()), 'expected one html example'))
})

test('does not count an example placeholder inside any kind of code block', () => {
  const fenced = converted.replace(
    '## States',
    '~~~md\n<!-- example: plain -->\n~~~\n\n## States',
  )
  const { page: rendered } = renderForCheck(page(fenced), sources())
  assert.deepEqual(checkPage(rendered, facts()), [])
})

test('does not count an html block in a React-only package block', () => {
  const withReactSnippet = converted.replace(
    '## States',
    '<!-- package: react -->\n\n```html\n<span class="pathable-widget"></span>\n```\n\n<!-- /package -->\n\n## States',
  )
  const { page: rendered, errors } = renderForCheck(
    page(withReactSnippet),
    sources(),
  )
  assert.deepEqual(errors, [])
  assert.deepEqual(checkPage(rendered, facts()), [])
})

test('reads a fixture shown in a fence longer than three backticks', () => {
  const backticks = sources()
  backticks.fixtures.set('code', {
    description: undefined,
    html: '<span class="pathable-widget--odd">```</span>\n',
  })
  const { page: rendered, errors } = renderForCheck(page(converted), backticks)
  assert.deepEqual(errors, [])
  assert.match(rendered.markdown, /^````html$/mu)
  assert.ok(
    includes(
      checkPage(rendered, facts()),
      'the html example uses .pathable-widget--odd',
    ),
  )
})

test('tracks coverage by state, not by markup two states share', () => {
  const shared = sources()
  shared.fixtures.set('loud-again', { description: undefined, html: loud })
  const onlyLoud = converted.replace('<!-- examples -->\n', '')
  const { errors } = renderForCheck(page(onlyLoud), shared)
  assert.ok(includes(errors, 'fixtures/widget/loud-again.html is not shown'))
  assert.ok(includes(errors, 'fixtures/widget/plain.html is not shown'))
})

test('fails on a placeholder in a React block that names no fixture', () => {
  const reactOnly = reactConverted.replace(
    '## States',
    '<!-- package: react -->\n\n<!-- example: missing-state -->\n\n<!-- /package -->\n\n## States',
  )
  const examples = new Map([
    ['loud', 'export default <Widget loud />\n'],
    ['plain', 'export default <Widget />\n'],
  ])
  const { errors } = renderForCheck(page(reactOnly), sources({ examples }))
  assert.ok(
    includes(errors, 'fixtures/widget/missing-state.html does not exist'),
  )
})

// --- Utility and token pages ----------------------------------------------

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
const utilityCss = () => readCss('.margin-2 { margin: 1rem; }')
const utilityFacts = () => ({ css: utilityCss() })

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

test('the classes in a utility page example must be in the compiled CSS', () => {
  const unknown = utility(
    utilityFront,
    uswdsBody(UTILITY_SECTIONS, '<span class="margin-2 margin-99"></span>'),
  )
  assert.deepEqual(checkPage(unknown, utilityFacts()), [
    'the html example uses .margin-99, which the compiled CSS does not define',
  ])
})

test('reads a responsive utility class, escaped in the CSS, by its unescaped name', () => {
  const responsive = readCss(
    '@media (min-width: 40em) { .tablet\\:margin-2 { margin: 1rem } }',
  )
  assert.ok(responsive.classes.has('tablet:margin-2'))
})

test('a utility or token page may not name a custom property or a usa- class', () => {
  const named = utility(
    utilityFront,
    uswdsBody(UTILITY_SECTIONS) + '\nUse `--margin-gap`.\n',
  )
  assert.ok(
    includes(
      checkPage(named, utilityFacts()),
      'a page names no custom property',
    ),
  )
  const prefixed = utility(
    utilityFront,
    uswdsBody(UTILITY_SECTIONS) + '\nSee usa-sr-only.\n',
  )
  assert.ok(
    includes(checkPage(prefixed, utilityFacts()), 'must not mention usa-'),
  )
})

test('a utility page shows its fixtures under States', () => {
  const states =
    utilityFront +
    uswdsBody(UTILITY_SECTIONS, '<!-- example: spaced -->')
      .replace('## States\n\nText.', '## States\n\n<!-- examples -->')
      .replace(
        '```html\n<!-- example: spaced -->\n```',
        '<!-- example: spaced -->',
      )
  const fixtureSources = {
    fixtures: new Map([
      ['spaced', { html: '<span class="margin-2"></span>\n' }],
    ]),
    examples: undefined,
    component: undefined,
  }
  const { page: rendered, errors } = renderForCheck(
    utility(states, ''),
    fixtureSources,
  )
  assert.deepEqual(errors, [])
  assert.deepEqual(checkPage(rendered, utilityFacts()), [])

  const missing = states.replace('<!-- examples -->', 'Nothing.')
  const bare = renderForCheck(utility(missing, ''), fixtureSources)
  assert.ok(
    includes(checkPage(bare.page, utilityFacts()), '"<!-- examples -->"'),
  )
})

test('the index groups tokens, utilities and components, naming a class only for components', () => {
  const index = renderIndex([page(), utility()])
  assert.ok(index.indexOf('## Utilities') < index.indexOf('## Components'))
  assert.ok(
    index.includes(
      '\n- [Spacing](widget.md) (utility): Space utilities.\n'.replace(
        'widget.md',
        'widget.md',
      ),
    ),
  )
  assert.ok(!index.includes('## Design tokens'))
})

// --- Settings pages -------------------------------------------------------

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

test('a settings page may name Sass settings but no example, placeholder, custom property or usa- class', () => {
  const sass = settings(
    settingsFront,
    settingsBody(undefined, 'Set `$theme-color-primary` in `@use` ... with.\n'),
  )
  assert.deepEqual(checkPage(sass, utilityFacts()), [])

  const html = settings(
    settingsFront,
    settingsBody(undefined, '```html\n<span class="margin-2"></span>\n```\n'),
  )
  assert.ok(includes(checkPage(html, utilityFacts()), 'has no example'))

  const placeholder = settings(
    settingsFront,
    settingsBody(undefined, '<!-- examples -->\n'),
  )
  assert.ok(
    includes(
      checkPage(placeholder, utilityFacts()),
      'has no fixture or example',
    ),
  )

  const property = settings(
    settingsFront,
    settingsBody(undefined, 'See `--pathable-color-link`.\n'),
  )
  assert.ok(
    includes(
      checkPage(property, utilityFacts()),
      'documents Sass settings only',
    ),
  )

  const usa = settings(
    settingsFront,
    settingsBody(undefined, 'The usa-link.\n'),
  )
  assert.ok(includes(checkPage(usa, utilityFacts()), 'usa-'))
})

test('a settings page renders for the check without a fixture folder', () => {
  const { page: rendered, errors } = renderForCheck(settings(), {
    fixtures: new Map(),
    examples: undefined,
    component: undefined,
  })
  assert.deepEqual(errors, [])
  assert.deepEqual(checkPage(rendered, utilityFacts()), [])
})

test('the index lists no settings page', () => {
  const index = renderIndex([page(), settings()])
  assert.ok(!index.includes('settings-color.md'))
  assert.ok(!index.includes('Color'))
})

// --- PathAble utility classes ----------------------------------------------

const utilitiesCss = `
.pathable-margin-top-2 { margin-top: 1rem; }
.pathable-bg-link { background-color: #015a76; }
.hover\\:pathable-bg-link:hover { background-color: #015a76; }
.focus\\:pathable-bg-link:focus { background-color: #015a76; }
.pathable-bg-link:not(:where(.pathable-button, .pathable-link)) { --x: 1; }
`
const utilityFacts2 = (
  declared = ['pathable-bg-<role>', 'hover:pathable-bg-<role>'],
) => ({
  css: readCss(`.margin-2 { margin: 1rem; } ${utilitiesCss}`),
  utilities: readUtilityClasses(utilitiesCss),
  utilityPatterns: utilityPatterns([{ data: { classes: declared } }]),
})
const withExample = (example) =>
  utility(utilityFront, uswdsBody(UTILITY_SECTIONS, example))

test('readUtilityClasses ignores classes inside a pseudo-class argument', () => {
  const found = readUtilityClasses(utilitiesCss)
  assert.ok(found.has('pathable-bg-link'))
  assert.ok(found.has('hover:pathable-bg-link'))
  assert.ok(!found.has('pathable-button'))
  assert.ok(!found.has('pathable-link'))
})

test('a page citing an undeclared pathable utility fails', () => {
  const errors = checkPage(
    withExample('<span class="pathable-margin-top-2"></span>'),
    utilityFacts2(),
  )
  assert.ok(includes(errors, '.pathable-margin-top-2 is a PathAble utility'))
})

test('declared pathable utilities and their hover variant pass', () => {
  const example =
    '<span class="pathable-bg-link hover:pathable-bg-link"></span>'
  assert.deepEqual(checkPage(withExample(example), utilityFacts2()), [])
})

test('a focus: variant is not declared by the hover: pattern', () => {
  const errors = checkPage(
    withExample('<span class="focus:pathable-bg-link"></span>'),
    utilityFacts2(),
  )
  assert.ok(includes(errors, '.focus:pathable-bg-link is a PathAble utility'))
})

test('a guarantee claim citing an undeclared utility fails', () => {
  const front = utilityFront.replace(
    'claim: margin-2 sets margin to 1rem.',
    'claim: pathable-margin-top-2 sets margin.',
  )
  const errors = checkPage(utility(front), utilityFacts2())
  assert.ok(includes(errors, '.pathable-margin-top-2 is a PathAble utility'))
})

test('a component class used only inside :not(:where()) is not a utility', () => {
  const found = readUtilityClasses(utilitiesCss)
  assert.deepEqual(
    undeclaredUtilityClasses(
      new Set(['pathable-button']),
      found,
      utilityPatterns([]),
    ),
    [],
  )
})

// The consumer entry point, components/SKILL.md.

const ROOT = '/pkg'
const entryPackage = {
  files: ['README.md', 'components', 'dist'],
  exports: {
    '.': './dist/styles.css',
    './theme': './dist/theme-default.css',
    './components/*': './components/*',
    './css/*': './dist/css/*',
  },
}
const built = new Set([
  '/pkg/README.md',
  '/pkg/BRAND_RULES.md',
  '/pkg/components/index.md',
  '/pkg/dist/styles.css',
  '/pkg/dist/theme-default.css',
  '/pkg/dist/css/base.css',
])
const entryHead = '---\nname: skill\ndescription: Does a thing.\n---\n\n'
const checkEntry = (body, head = entryHead) =>
  checkEntryPoint(`${head}${body}`, {
    packageJson: entryPackage,
    exists: (path) => built.has(path),
    root: ROOT,
  })

test('an entry point with links and imports that resolve passes', () => {
  assert.deepEqual(
    checkEntry(
      "[index](index.md#top) [site](https://x.test) [here](#a)\n\n```css\n@import '@pathableai/styles';\n@import '@pathableai/styles/css/base.css';\n```\n\nUse `@pathableai/styles/theme`.\n",
    ),
    [],
  )
})

test('a link that leaves the package fails', () => {
  assert.match(checkEntry('[x](../../README.md)\n').join('\n'), /leaves/u)
})

test('a link to a file the package does not ship fails', () => {
  built.add('/pkg/BRAND_RULES.md')
  assert.match(
    checkEntry('[x](../BRAND_RULES.md)\n').join('\n'),
    /"files" does not ship/u,
  )
})

test('a link to a missing file fails', () => {
  assert.match(checkEntry('[x](gone.md)\n').join('\n'), /does not exist/u)
})

test('an import the exports map does not name fails', () => {
  assert.match(
    checkEntry('`@pathableai/styles/nope`\n').join('\n'),
    /not exported/u,
  )
})

test('an exported import whose file is not built fails', () => {
  assert.match(
    checkEntry(
      "```css\n@import '@pathableai/styles/css/gone.css';\n```\n",
    ).join('\n'),
    /does not exist in the built package/u,
  )
})

test('resolves wildcard exports to the longest matching pattern', () => {
  const map = { './css/*': './dist/css/*', './*': './x/*' }
  assert.equal(resolveExport(map, './css/base.css'), './dist/css/base.css')
  assert.equal(resolveExport(map, './other'), './x/other')
  assert.equal(resolveExport({ '.': './a.css' }, '.'), './a.css')
  assert.equal(resolveExport({ './a': './a.css' }, './b'), undefined)
})

test('a specifier with a placeholder is skipped', () => {
  assert.deepEqual(
    packageSpecifiers(
      '`@pathableai/styles/css/<file>` and `@pathableai/styles`',
    ),
    ['@pathableai/styles'],
  )
  assert.deepEqual(checkEntry('`@pathableai/styles/css/<file>`\n'), [])
})

test('missing front matter or an empty field fails', () => {
  assert.match(checkEntry('Body\n', '').join('\n'), /front matter/u)
  assert.match(
    checkEntry('Body\n', '---\nname: skill\n---\n\n').join('\n'),
    /"description"/u,
  )
  assert.match(
    checkEntry('Body\n', '---\nname: ""\ndescription: x\n---\n\n').join('\n'),
    /"name"/u,
  )
})

// --- Accessibility claim declarations --------------------------------------

const claimsRoot = mkdtempSync(join(tmpdir(), 'component-pages-claims-'))
after(() => rmSync(claimsRoot, { recursive: true, force: true }))
mkdirSync(join(claimsRoot, 'widget'))
writeFileSync(
  join(claimsRoot, 'widget', 'default.html'),
  '<span class="pathable-widget"><b id="a"></b><b id="b"></b></span>',
)

const REGIONS = [
  { id: 'first-part', fixture: 'default', selector: '#a' },
  { id: 'second-part', fixture: 'default', selector: '#b' },
]
const declaredFamilies = () =>
  Object.fromEntries(
    FAMILIES.map(({ id }) => [
      id,
      id === 'colour-alone'
        ? {
            cases: ['default'],
            cues: { default: 'A label.' },
            distinct: [['first-part', 'second-part']],
          }
        : { cases: ['default'] },
    ]),
  )
const declared = (accessibility, front = frontMatter) =>
  page(
    front.replace(
      'guarantees:',
      `${stringify({ accessibility: { regions: REGIONS, ...accessibility } })}guarantees:`,
    ) + body,
  )

test('accepts a valid accessibility declaration on a static page', () => {
  const valid = declared({ families: declaredFamilies() })
  assert.deepEqual(checkPage(valid, facts({ fixturesRoot: claimsRoot })), [])
})

// A declaring page as the package renders it: placeholders in place.
const declaredConverted = (accessibility) =>
  page(
    converted
      .replace(
        'guarantees:',
        `${stringify({ accessibility: { regions: REGIONS, ...accessibility } })}guarantees:`,
      )
      .replace(
        '## Guarantees\n\nText.\n',
        '## Guarantees\n\nText.\n\n<!-- accessibility -->\n',
      ),
  )

test('reports declaration errors through the rendered page', () => {
  const duplicate = declaredConverted({
    families: declaredFamilies(),
    regions: [REGIONS[0], { ...REGIONS[1], id: 'first-part' }],
  })
  const { page: rendered, errors } = renderForCheck(duplicate, sources())
  assert.deepEqual(errors, [])
  assert.deepEqual(checkPage(rendered, facts({ fixturesRoot: claimsRoot })), [
    'accessibility: region "first-part": duplicate id',
    'accessibility family "colour-alone": "distinct" names "second-part", which is not a declared region',
  ])
})

test('reports a react declaration error through the rendered page', () => {
  const reactless = page(
    converted.replace('variants:', 'react:\n  export: Widget\nvariants:'),
  )
  const { page: rendered, errors } = renderForCheck(reactless, sources())
  assert.deepEqual(errors, [])
  assert.deepEqual(checkPage(rendered, facts()), [
    'widget: react.props must be a list (it may be empty)',
  ])
})

test('reports a declaration without families instead of throwing', () => {
  const lacking = declaredConverted({})
  const { page: rendered, errors } = renderForCheck(lacking, sources())
  assert.equal(rendered, undefined)
  assert.ok(includes(errors, 'accessibility: missing "families"'))
})

test('reports a family entry of the wrong shape instead of throwing', () => {
  const lacking = declaredConverted({
    families: { 'text-contrast': { cases: 'loud' } },
  })
  const { page: rendered, errors } = renderForCheck(lacking, sources())
  assert.equal(rendered, undefined)
  assert.ok(
    includes(
      errors,
      'accessibility family "text-contrast": "cases" must be a non-empty list',
    ),
  )
})

test('accepts a valid declaration through the rendered page', () => {
  const valid = declaredConverted({ families: declaredFamilies() })
  const { page: rendered, errors } = renderForCheck(valid, sources())
  assert.deepEqual(errors, [])
  assert.deepEqual(checkPage(rendered, facts({ fixturesRoot: claimsRoot })), [])
})

test('reports a malformed accessibility declaration', () => {
  const families = declaredFamilies()
  delete families.keyboard
  families.reflow = { 'not-applicable': 'Two-dimensional.' }
  const errors = checkPage(
    declared({ families }),
    facts({ fixturesRoot: claimsRoot }),
  )
  assert.ok(includes(errors, 'family "keyboard" is neither claimed'))
  assert.ok(includes(errors, 'reflow cannot be marked not applicable'))
  assert.ok(errors.every((error) => !error.startsWith('widget.md')))
})

test('rejects an accessibility declaration on a page that is not static', () => {
  const tokens = {
    ...page(
      `---
name: Colour
slug: tokens-color
kind: token
summary: Colour tokens.
uswds: https://designsystem.digital.gov/design-tokens/color/
accessibility:
  families: {}
guarantees:
  - id: x
    claim: Y.
---
` + uswdsBody(TOKEN_SECTIONS),
    ),
    slug: 'tokens-color',
  }
  const errors = checkPage(tokens, { css: utilityCss() })
  assert.ok(includes(errors, 'only a static page may declare accessibility'))
  assert.ok(!includes(errors, 'unknown front matter field'))
})

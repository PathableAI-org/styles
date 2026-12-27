import assert from 'node:assert/strict'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test, { after } from 'node:test'

import { stringify } from 'yaml'

import {
  FAMILIES,
  REQUIRED_SECTIONS,
  SETTINGS_SECTIONS,
  SETTINGS_VALUES_SECTION,
  TOKEN_SECTIONS,
  UTILITY_SECTIONS,
  renderIndex,
} from '@pathableai/component-pages'

import {
  catalogScopeProblems,
  checkEntryPoint,
  checkExecuted,
  checkPage,
  currentRecords,
  internalFolderProblems,
  reactExampleProblems,
  interactiveReactProblems,
  internalSlugOf,
  modifiersOf,
  packageSpecifiers,
  readCss,
  reactOnlyBindingProblems,
  readInternalClasses,
  readInternalClassesBySlug,
  readInternalEntries,
  reactOnlyPageProblems,
  renderForCheck,
  renderTrace,
  resolveExport,
  wrapperComponents,
} from './check-component-pages.mjs'
import {
  readUtilityClasses,
  undeclaredUtilityClasses,
  utilityPatterns,
} from '@pathableai/component-docs/utilities'
import {
  parseFrontMatter as parsePage,
  readPages,
} from '@pathableai/component-pages'

const STORY = 'widgets-widget--all-variants'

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
      '\n- [Widget (`pathable-widget`)](widget.md) (component): A test widget.\n',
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
      // Not static in styles, so the styles page needs no css-files.
      renderForCheck(
        page(
          frontMatter
            .replace(
              'styles:\n    behaviour: static',
              'styles:\n    behaviour: interactive',
            )
            .replace(
              '  react:\n    behaviour: static\n    visibility: public\n',
              '',
            ) + body.replace('<!-- variants -->\n', ''),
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

test('rejects an accessibility declaration on a page that is not a component page', () => {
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
  assert.ok(
    includes(errors, 'only a component page may declare accessibility claims'),
  )
  assert.ok(!includes(errors, 'unknown front matter field'))
})

// --- Interactive pages ----------------------------------------------------

/** `shorthand` lists `<package>: <visibility>` lines; each package is interactive. */
const interactive = (shorthand = 'styles: internal') =>
  page(`---
name: Widget
slug: widget
kind: component
summary: A test widget.
implementations:
${shorthand
  .split('\n')
  .map((line) => {
    const [name, visibility] = line.split(': ')
    return `  ${name}:\n    behaviour: interactive\n    visibility: ${visibility}`
  })
  .join('\n')}
---

# Widget

A test widget. It does little.

## When to use

Text.

## Guarantees

Text.

<!-- behaviour -->

## The consumer owns

Text.
`)

test('an interactive page is not failed by the static-page rules', () => {
  // No styles-class, variants, example, fixture or accessibility declaration,
  // and no matching class in the compiled CSS.
  assert.deepEqual(checkPage(interactive(), facts()), [])
  assert.deepEqual(checkPage(interactive('react: public'), facts()), [])
})

test('an interactive page still fails its own page-only rules', () => {
  const broken = interactive()
  const errors = checkPage(
    { ...broken, markdown: broken.markdown.replace('<!-- behaviour -->', '') },
    facts(),
  )
  assert.ok(includes(errors, 'exactly one "<!-- behaviour -->"'))
})

const entries = (styles = [], react = []) => ({
  styles: new Map(
    styles.map((slug) => [slug, `packages/styles/src/internal/_${slug}.scss`]),
  ),
  react: new Map(
    react.map((slug) => [slug, `packages/react/src/internal/${slug}`]),
  ),
})
const folderMessages = (pages, found) =>
  internalFolderProblems(pages, found).map((problem) => problem.message)

test('an internal declaration agrees with an entry in the internal folder', () => {
  assert.deepEqual(folderMessages([interactive()], entries(['widget'])), [])
  assert.deepEqual(
    folderMessages(
      [interactive('styles: public\nreact: internal')],
      entries([], ['widget']),
    ),
    [],
  )
})

test('a package declared internal with no entry is a problem', () => {
  const messages = folderMessages([interactive()], entries())
  assert.equal(messages.length, 1)
  assert.match(
    messages[0],
    /implementations\.styles\.visibility is internal.*no entry for "widget"/u,
  )
})

test('an entry for a package declared public or absent is a problem', () => {
  assert.match(
    folderMessages([interactive('styles: public')], entries(['widget']))[0],
    /declares implementations\.styles\.visibility as public/u,
  )
  assert.match(
    folderMessages(
      [interactive('react: internal')],
      entries(['widget'], ['widget']),
    )[0],
    /does not declare styles/u,
  )
  assert.match(
    folderMessages([page()], entries(['widget']))[0],
    /declares implementations\.styles\.visibility as public/u,
  )
  assert.match(
    folderMessages(
      [{ slug: 'widget', data: { kind: 'utility' } }],
      entries(['widget']),
    )[0],
    /only a component page may have an internal implementation/u,
  )
})

test('an internal entry with no page is an orphan', () => {
  const messages = folderMessages([interactive()], entries(['widget', 'ghost']))
  assert.equal(messages.length, 1)
  assert.match(messages[0], /no component page "ghost\.md"/u)
})

test('the React internal folder keeps its shared helpers', () => {
  // packages/react/src/internal/ already holds helpers of public components;
  // only a slug an interactive page owns is constrained there.
  assert.deepEqual(
    folderMessages([page()], entries([], ['widget', 'resolvers'])),
    [],
  )
  assert.match(
    folderMessages(
      [interactive('styles: internal')],
      entries(['widget'], ['widget']),
    )[0],
    /does not declare react/u,
  )
})

test('the current tree agrees with the pages', () => {
  assert.deepEqual(
    internalFolderProblems(readPages(), readInternalEntries()),
    [],
  )
})

test('an entry belongs to the slug of its base name', () => {
  assert.equal(internalSlugOf('_accordion.scss', false), 'accordion')
  assert.equal(internalSlugOf('accordion.css', false), 'accordion')
  assert.equal(internalSlugOf('accordion', true), 'accordion')
  assert.equal(internalSlugOf('accordion.d.ts', false), 'accordion')
  assert.equal(internalSlugOf('accordion.css.map', false), undefined)
})

test('reads the entries of the internal folders of each package', () => {
  const root = mkdtempSync(join(tmpdir(), 'internal-'))
  after(() => rmSync(root, { recursive: true, force: true }))
  mkdirSync(join(root, 'packages/styles/src/internal'), { recursive: true })
  mkdirSync(join(root, 'packages/styles/dist/internal'), { recursive: true })
  mkdirSync(join(root, 'packages/react/src/internal/tabs'), { recursive: true })
  writeFileSync(join(root, 'packages/styles/src/internal/_accordion.scss'), '')
  writeFileSync(join(root, 'packages/styles/dist/internal/accordion.css'), '')
  const found = readInternalEntries(root)
  assert.deepEqual([...found.styles.keys()], ['accordion'])
  assert.deepEqual([...found.react.keys()], ['tabs'])
})

test('a component page with no React implementation fails when it has React examples', () => {
  const stylesOnly = page(
    frontMatter.replace(
      '  react:\n    behaviour: static\n    visibility: public\n',
      '',
    ) + body,
  )
  const coverage = new Map([['widget', new Map()]])
  const problems = reactExampleProblems([stylesOnly], coverage)
  assert.equal(problems.length, 1)
  assert.match(problems[0], /^widget\.md: .*declares no React implementation/u)
  // No examples: nothing expects any. A page that names React is not touched.
  assert.deepEqual(reactExampleProblems([stylesOnly], new Map()), [])
  assert.deepEqual(reactExampleProblems([page()], coverage), [])
})

test('a React internal entry is constrained by the React implementation of its own page', () => {
  // Static and public in React, interactive in styles: the React entry for the
  // slug is a shared helper, not a constrained internal implementation.
  const mixed = page(
    frontMatter.replace(
      'styles:\n    behaviour: static',
      'styles:\n    behaviour: interactive',
    ) + body,
  )
  assert.deepEqual(folderMessages([mixed], entries([], ['widget'])), [])
  // Interactive in React and not declared internal: the entry is a problem.
  const reactInteractive = interactive('react: public')
  assert.match(
    folderMessages([reactInteractive], entries([], ['widget']))[0],
    /declares implementations\.react\.visibility as public/u,
  )
})

test('a React internal entry never constrains a page with no interactive implementation or a non-component page', () => {
  assert.deepEqual(
    folderMessages(
      [{ slug: 'widget', data: { kind: 'utility' } }],
      entries([], ['widget']),
    ),
    [],
  )
  const stylesOnly = page(
    frontMatter.replace(
      '  react:\n    behaviour: static\n    visibility: public\n',
      '',
    ) + body,
  )
  assert.deepEqual(folderMessages([stylesOnly], entries([], ['widget'])), [])
})

// --- React-only pages --------------------------------------------------------

const reactOnlyFront = `---
name: Widget
slug: widget
kind: component
summary: A test widget.
implementations:
  styles:
    behaviour: interactive
    visibility: internal
  react:
    behaviour: interactive
    visibility: public
react:
  export: Widget
  props: []
---
`
const reactOnlyBody = (extra = '') => `
# Widget

A test widget. It does little.

## When to use

Text.

<!-- example: default -->
${extra}
## Guarantees

<!-- behaviour -->

## The consumer owns

Text.
`
const reactOnlyPage = (markdown) => page(markdown)
const reactOnlySources = (example = '<Widget />') => ({
  fixtures: new Map([
    ['default', { description: 'The widget.', html: '<p>Hi</p>\n' }],
  ]),
  examples: new Map([
    ['default', `import { Widget } from '@pathableai/react'\n\n${example}\n`],
  ]),
  covered: new Set(['widget']),
  guarantees: 'G.',
  stylesPage: '',
  behaviour: {
    name: 'Widget',
    scenarios: [
      { name: 'It opens', steps: [{ keyword: 'Given', text: 'a widget' }] },
    ],
    invariants: [],
    deviations: [],
  },
})
const internalClasses = new Set(['pathable-internal-x'])
const outputProblems = (markdown, example) =>
  reactOnlyPageProblems(
    reactOnlyPage(markdown),
    reactOnlySources(example),
    internalClasses,
  )

test('the output of a clean React-only page has no problem', () => {
  assert.deepEqual(outputProblems(reactOnlyFront + reactOnlyBody()), [])
})

test('a Class column planted in a React-only page fails its output check', () => {
  const planted =
    '\n| Axis | Value | Class | What it is for |\n| --- | --- | --- | --- |\n| a | b | none | c |\n'
  const problems = outputProblems(reactOnlyFront + reactOnlyBody(planted))
  assert.ok(
    problems.some((problem) =>
      problem.includes('react/widget.md has a table with a Class column'),
    ),
  )
  assert.ok(
    problems.some((problem) =>
      problem.includes('widget.mdx has a table with a Class column'),
    ),
  )
})

test('an internal class planted in a code panel fails the output check', () => {
  const problems = outputProblems(
    reactOnlyFront + reactOnlyBody(),
    '<Widget className="pathable-internal-x" />',
  )
  assert.ok(
    problems.some((problem) =>
      problem.includes(
        'react/widget.md names the internal class pathable-internal-x in a jsx code block',
      ),
    ),
  )
  assert.ok(
    problems.some((problem) =>
      problem.includes(
        'widget.stories.tsx names the internal class pathable-internal-x in a Storybook story react source',
      ),
    ),
  )
})

test('the internal classes are those the internal stylesheets define', () => {
  const dir = mkdtempSync(join(tmpdir(), 'internal-css-'))
  try {
    writeFileSync(
      join(dir, 'widget.css'),
      '.pathable-internal-x { color: red; }\n',
    )
    assert.deepEqual([...readInternalClasses(dir)], ['pathable-internal-x'])
    assert.deepEqual([...readInternalClasses(join(dir, 'missing'))], [])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('a class the public CSS also defines is not internal', () => {
  const root = mkdtempSync(join(tmpdir(), 'dist-css-'))
  try {
    const dir = join(root, 'internal')
    mkdirSync(dir)
    writeFileSync(
      join(dir, 'widget.css'),
      '.pathable-internal-x { color: red; }\n.pathable-shared .pathable-internal-x { color: blue; }\n',
    )
    writeFileSync(
      join(root, 'styles.css'),
      '.pathable-shared { color: red; }\n',
    )
    assert.deepEqual(
      [...readInternalClasses(dir, root)],
      ['pathable-internal-x'],
    )
    assert.deepEqual(
      [...readInternalClassesBySlug(dir, root).get('widget')],
      ['pathable-internal-x'],
    )
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a React-only styles binding must be none or a class its internal stylesheet defines', () => {
  const page = {
    slug: 'widget',
    data: {
      variants: [
        {
          axis: 'tone',
          default: 'plain',
          values: [
            { value: 'plain', styles: 'none' },
            { value: 'loud', styles: 'pathable-internal-x' },
            { value: 'odd', styles: 'pathable-missing' },
          ],
        },
      ],
    },
  }
  assert.deepEqual(reactOnlyBindingProblems(page, internalClasses), [
    'variant "tone=odd": the styles binding "pathable-missing" is not a class that dist/internal/widget.css defines',
  ])
})

const componentsReadme = readFileSync(
  join(import.meta.dirname, '../../../components/README.md'),
  'utf8',
)

/** The README with its row for `component` replaced by `row`. */
function withRow(component, row) {
  const line = new RegExp(`^\\| ${component} +\\|.*$`, 'mu')
  assert.match(componentsReadme, line)
  return componentsReadme.replace(line, row)
}

test('the catalog scope table and the real pages pass the catalog rules', () => {
  assert.deepEqual(catalogScopeProblems(componentsReadme), [])
  assert.deepEqual(interactiveReactProblems(readPages()), [])
})

test('a catalog row outside the three exclusions must be included', () => {
  const readme = withRow('Modal', '| Modal | Excluded for product fit |')
  assert.deepEqual(catalogScopeProblems(readme), [
    'components/README.md: the Catalog scope row "Modal" must be "Included"',
  ])
})

test('the catalog scope table lists each USWDS component exactly once', () => {
  const without = componentsReadme.replace(/^\| Modal +\|.*\n/mu, '')
  assert.deepEqual(catalogScopeProblems(without), [
    'components/README.md: the Catalog scope table is missing "Modal"',
  ])
  const row = '| Modal | Included |'
  assert.deepEqual(
    catalogScopeProblems(withRow('Modal', `${row}\n| Carousel | Included |`)),
    [
      'components/README.md: the Catalog scope table lists "Carousel", which is not in the USWDS catalog',
    ],
  )
  assert.deepEqual(catalogScopeProblems(withRow('Modal', `${row}\n${row}`)), [
    'components/README.md: the Catalog scope table lists "Modal" more than once',
  ])
})

test('an interactive page must declare a public React implementation', () => {
  const styles = { behaviour: 'interactive', visibility: 'internal' }
  const page = (react) => ({
    file: 'widget.md',
    data: { kind: 'component', implementations: { styles, ...react } },
  })
  const expected = [
    'widget.md: an interactive component page must declare its React implementation "visibility: public"',
  ]
  assert.deepEqual(
    interactiveReactProblems([
      page({ react: { behaviour: 'interactive', visibility: 'internal' } }),
    ]),
    expected,
  )
  assert.deepEqual(interactiveReactProblems([page({})]), expected)
})

import { afterAll, assert, beforeAll, describe, it } from '@effect/vitest'
import { chromium, type Browser, type Page } from 'playwright'

import {
  changedRules,
  conditionsForRules,
  moduleTouch,
  selectorClasses,
} from '../visual-capture/css-diff.ts'
import {
  collectContrast,
  composite,
  contrastRatio,
  diffRgba,
  isLargeText,
  parseCssColor,
  type ContrastRow,
} from '../visual-capture/measure.ts'
import {
  VIEWPORTS,
  captureVerdict,
  chooseFixtures,
  stageOneConditions,
  stageTwoConditions,
  type CssManifest,
} from '../visual-capture/select.ts'

describe('changedRules', () => {
  it('is empty for identical sheets, whatever the whitespace', () => {
    assert.deepStrictEqual(
      changedRules('.a{color:red}', '.a {\n  color: red;\n}'),
      [],
    )
  })

  it('reports the rules whose declarations changed, on both sides', () => {
    const rules = changedRules(
      '.pathable-a{color:red;margin:0}.pathable-b{top:0}',
      '.pathable-a{color:blue;margin:0}.pathable-b{top:0}',
    )
    assert.strictEqual(rules.length, 2)
    assert.deepStrictEqual(rules[0], {
      context: [],
      selectors: ['.pathable-a'],
      properties: ['color', 'margin'],
    })
  })

  it('reports added and removed rules and counts duplicates', () => {
    assert.strictEqual(changedRules('.a{x:1}', '.a{x:1}.b{x:1}').length, 1)
    assert.strictEqual(changedRules('.a{x:1}.a{x:1}', '.a{x:1}').length, 1)
  })

  it('keys a rule by its context', () => {
    const rules = changedRules(
      '@media (min-width:10px){.a{x:1}}',
      '@media (min-width:20px){.a{x:1}}',
    )
    assert.deepStrictEqual(
      rules.map((rule) => rule.context),
      [['@media (min-width:10px)'], ['@media (min-width:20px)']],
    )
  })

  it('gives at-rules with declarations, keyframes and statements no selectors', () => {
    const rules = changedRules(
      '',
      '@font-face{font-family:A;src:url(a)}@keyframes spin{from{opacity:0}}@layer a, b;',
    )
    assert.strictEqual(rules.length, 3)
    assert.isTrue(rules.every((rule) => rule.selectors === null))
    assert.deepStrictEqual(rules[0]?.properties, ['font-family', 'src'])
    assert.deepStrictEqual(rules[1]?.context, ['@keyframes spin'])
    assert.deepStrictEqual(rules[2]?.properties, [])
  })

  it('lists every selector of a rule', () => {
    const [rule] = changedRules('', '.a, .b{x:1}')
    assert.deepStrictEqual(rule?.selectors, ['.a', '.b'])
  })
})

describe('selectorClasses', () => {
  it('collects the pathable classes a selector requires', () => {
    assert.deepStrictEqual(
      selectorClasses('.pathable-card .pathable-card__body:hover'),
      new Set(['pathable-card', 'pathable-card__body']),
    )
  })

  it('drops :not, :is, :where and :has with balanced parentheses', () => {
    assert.deepStrictEqual(
      selectorClasses(
        '.pathable-a:not(.pathable-b:not(.pathable-c)) .pathable-d:is(.pathable-e, .x):where(.pathable-f):has(> .pathable-g)',
      ),
      new Set(['pathable-a', 'pathable-d']),
    )
  })

  it('collects non-pathable classes and unescapes them', () => {
    assert.deepStrictEqual(
      selectorClasses('.usa-button.tablet\\:grid-col, div'),
      new Set(['usa-button', 'tablet:grid-col']),
    )
  })

  it('requires no class from a bare element selector', () => {
    assert.strictEqual(selectorClasses('div[href$=".pdf"]').size, 0)
  })
})

describe('moduleTouch', () => {
  it('lists one class array per distinct selector', () => {
    const touch = moduleTouch([
      {
        context: [],
        selectors: ['.pathable-a .pathable-b', '.pathable-c'],
        properties: [],
      },
      { context: [], selectors: ['.pathable-c'], properties: [] },
    ])
    assert.deepStrictEqual(touch, [
      ['pathable-a', 'pathable-b'],
      ['pathable-c'],
    ])
  })

  it('is null for a rule with no selectors or no class', () => {
    assert.strictEqual(
      moduleTouch([{ context: [], selectors: null, properties: [] }]),
      null,
    )
    assert.strictEqual(
      moduleTouch([
        { context: [], selectors: ['.pathable-a', 'div'], properties: [] },
      ]),
      null,
    )
    assert.strictEqual(
      moduleTouch([
        {
          context: [],
          selectors: ['.pathable-a:not(.pathable-b)'],
          properties: [],
        },
      ])?.length,
      1,
    )
    assert.strictEqual(
      moduleTouch([
        { context: [], selectors: [':not(.pathable-a)'], properties: [] },
      ]),
      null,
    )
  })
})

describe('conditionsForRules', () => {
  const rule = (
    properties: ReadonlyArray<string>,
    context: ReadonlyArray<string> = [],
  ) => ({
    context,
    selectors: ['.pathable-a'],
    properties,
  })

  it('adds forced-colors for a colour property or a forced-colors context', () => {
    for (const property of [
      'color',
      'background-color',
      'border-top-color',
      'border-block-start',
      'outline',
      'box-shadow',
      'text-decoration-color',
      'forced-color-adjust',
      '--pathable-x',
    ]) {
      assert.deepStrictEqual(
        conditionsForRules([rule([property])]),
        ['forced-colors'],
        property,
      )
    }
    assert.deepStrictEqual(
      conditionsForRules([
        rule(['margin'], ['@media (forced-colors: active)']),
      ]),
      ['forced-colors'],
    )
  })

  it('adds reduced-motion for transitions, animations and their contexts', () => {
    assert.deepStrictEqual(
      conditionsForRules([rule(['transition-duration'])]),
      ['reduced-motion'],
    )
    assert.deepStrictEqual(conditionsForRules([rule(['animation'])]), [
      'reduced-motion',
    ])
    assert.deepStrictEqual(
      conditionsForRules([rule(['opacity'], ['@keyframes a'])]),
      ['reduced-motion'],
    )
    assert.deepStrictEqual(
      conditionsForRules([
        rule(['margin'], ['@media (prefers-reduced-motion: reduce)']),
      ]),
      ['reduced-motion'],
    )
  })

  it('adds focus for a :focus selector, first in order, and not for a plain one', () => {
    const focusRule = (selector: string) => ({
      context: [],
      selectors: [selector],
      properties: ['margin'],
    })
    assert.deepStrictEqual(
      conditionsForRules([focusRule('.pathable-a:focus-visible')]),
      ['focus'],
    )
    assert.deepStrictEqual(conditionsForRules([focusRule('.pathable-a')]), [])
    assert.deepStrictEqual(
      conditionsForRules([
        rule(['transition']),
        rule(['color']),
        focusRule('.pathable-a:focus-within'),
        { context: [], selectors: null, properties: [] },
      ]),
      ['focus', 'forced-colors', 'reduced-motion'],
    )
  })

  it('returns both in order, and none for layout properties', () => {
    assert.deepStrictEqual(
      conditionsForRules([rule(['transition']), rule(['color'])]),
      ['forced-colors', 'reduced-motion'],
    )
    assert.deepStrictEqual(
      conditionsForRules([rule(['margin', 'border-radius', 'border-width'])]),
      [],
    )
    assert.deepStrictEqual(conditionsForRules([]), [])
  })
})

describe('chooseFixtures', () => {
  const html = {
    primary: '<button class="pathable-button">Go</button>',
    group:
      '<div class="pathable-button-group"><button class="pathable-button">A</button></div>',
    card: '<div class="pathable-card"></div>',
    plain: '<p>Text</p>',
  }
  const manifest: CssManifest = {
    modules: [
      { name: 'base', file: 'base.css', classes: [], requires: [] },
      {
        name: 'button',
        file: 'button.css',
        classes: ['pathable-button'],
        requires: ['base'],
      },
      {
        name: 'button-group',
        file: 'button-group.css',
        classes: ['pathable-button-group'],
        requires: ['button'],
      },
      {
        name: 'card',
        file: 'card.css',
        classes: ['pathable-card'],
        requires: ['base'],
      },
      { name: 'utilities', file: 'utilities.css', classes: [], requires: [] },
    ],
  }
  const fixtures = [
    { fixture: 'button/default.html', html: html.primary },
    { fixture: 'button-group/default.html', html: html.group },
    { fixture: 'card/default.html', html: html.card },
    { fixture: 'prose/default.html', html: html.plain },
  ]
  const choose = (
    options: Partial<Parameters<typeof chooseFixtures>[0]> = {},
  ) =>
    chooseFixtures({
      head: fixtures,
      base: fixtures,
      changedFixtures: new Set(),
      modules: [],
      manifests: { base: manifest, head: manifest },
      everyFixture: null,
      ...options,
    })
  const ids = (result: ReturnType<typeof chooseFixtures>) =>
    result.automatic.map((entry) => entry.fixture)

  it('chooses only fixtures that use a class a module touch names', () => {
    const result = choose({
      modules: [{ name: 'button', selectors: [['pathable-button']] }],
    })
    assert.deepStrictEqual(ids(result), [
      'button-group/default.html',
      'button/default.html',
    ])
    assert.deepStrictEqual(result.automatic[0], {
      fixture: 'button-group/default.html',
      new: false,
      reasons: ['Module "button" changed.'],
    })
  })

  it('chooses by a utility class the utilities module touches', () => {
    const modules = [{ name: 'utilities', selectors: [['bg-warning-lighter']] }]
    const withUtility = [
      ...fixtures,
      {
        fixture: 'prose/utility.html',
        html: '<p class="bg-warning-lighter">Text</p>',
      },
    ]
    const result = choose({ head: withUtility, base: withUtility, modules })
    assert.deepStrictEqual(ids(result), ['prose/utility.html'])
    assert.deepStrictEqual(result.automatic[0]?.reasons, [
      'Module "utilities" changed.',
    ])
  })

  it('needs every class of one selector', () => {
    const modules = [
      {
        name: 'button',
        selectors: [['pathable-button', 'pathable-card']],
      },
    ]
    assert.deepStrictEqual(ids(choose({ modules })), [])
  })

  it('chooses by modulesFor for a module with no selectors', () => {
    const result = choose({
      modules: [{ name: 'button', selectors: null }],
    })
    // The group requires the button module.
    assert.deepStrictEqual(ids(result), [
      'button-group/default.html',
      'button/default.html',
    ])
    assert.deepStrictEqual(
      ids(choose({ modules: [{ name: 'card', selectors: null }] })),
      ['card/default.html'],
    )
  })

  it('reads the base manifest for a module the head lacks', () => {
    const result = choose({
      modules: [{ name: 'card', selectors: null }],
      manifests: {
        base: manifest,
        head: { modules: manifest.modules.filter((m) => m.name !== 'card') },
      },
    })
    assert.deepStrictEqual(ids(result), ['card/default.html'])
  })

  it('chooses every head fixture for everyFixture', () => {
    const result = choose({ everyFixture: 'Everything.' })
    assert.strictEqual(result.automatic.length, 4)
    assert.deepStrictEqual(result.automatic[0]?.reasons, ['Everything.'])
  })

  it('chooses changed and new HTML', () => {
    const result = choose({
      base: fixtures.slice(1),
      changedFixtures: new Set(['card/default.html', 'button/default.html']),
    })
    assert.deepStrictEqual(ids(result), [
      'button/default.html',
      'card/default.html',
    ])
    assert.deepStrictEqual(result.automatic[0], {
      fixture: 'button/default.html',
      new: true,
      reasons: ['New fixture file.', 'Its HTML changed.'],
    })
    assert.deepStrictEqual(result.automatic[1]?.reasons, ['Its HTML changed.'])
  })

  it('lists removed fixtures and never chooses them', () => {
    const result = choose({
      head: fixtures.slice(0, 2),
      base: [...fixtures, { fixture: 'alert/default.html', html: '<p></p>' }],
      everyFixture: 'Everything.',
    })
    assert.deepStrictEqual(result.removed, [
      'alert/default.html',
      'card/default.html',
      'prose/default.html',
    ])
    assert.deepStrictEqual(ids(result), [
      'button-group/default.html',
      'button/default.html',
    ])
  })

  it('chooses nothing for a diff that touches no module or fixture', () => {
    assert.deepStrictEqual(choose(), { automatic: [], removed: [] })
  })

  it('lists one reason per matching cause', () => {
    const result = choose({
      modules: [
        { name: 'button', selectors: [['pathable-button']] },
        { name: 'button-group', selectors: null },
      ],
    })
    assert.deepStrictEqual(result.automatic[0]?.reasons, [
      'Module "button" changed.',
      'Module "button-group" changed.',
    ])
  })
})

describe('conditions and viewports', () => {
  it('captures default plus the diff conditions, then focus and 200% text', () => {
    assert.deepStrictEqual(stageOneConditions([]), ['default'])
    assert.deepStrictEqual(stageOneConditions(['forced-colors']), [
      'default',
      'forced-colors',
    ])
    assert.deepStrictEqual(stageTwoConditions(['default']), [
      'focus',
      'text-200',
    ])
  })

  it('leaves out of stage two what stage one already captured', () => {
    assert.deepStrictEqual(stageTwoConditions(['default', 'focus']), [
      'text-200',
    ])
  })

  it('names three viewports', () => {
    assert.deepStrictEqual(VIEWPORTS, {
      mobile: { width: 375, height: 812 },
      tablet: { width: 768, height: 1024 },
      desktop: { width: 1280, height: 900 },
    })
  })
})

describe('captureVerdict', () => {
  const pair = (status: string) => ({ status })

  it('is review for an error, a different pair or a new pair', () => {
    assert.strictEqual(
      captureVerdict({ errors: [{ step: 'x' }], pairs: [pair('same')] }),
      'review',
    )
    assert.strictEqual(
      captureVerdict({ errors: [], pairs: [pair('different')] }),
      'review',
    )
    assert.strictEqual(
      captureVerdict({ errors: [], pairs: [pair('same'), pair('new')] }),
      'review',
    )
  })

  it('is no-difference when every pair matches, and with no pairs', () => {
    assert.strictEqual(
      captureVerdict({ errors: [], pairs: [pair('same'), pair('same')] }),
      'no-difference',
    )
    assert.strictEqual(
      captureVerdict({ errors: [], pairs: [] }),
      'no-difference',
    )
  })
})

describe('contrast maths', () => {
  it('parses computed colours', () => {
    assert.deepStrictEqual(parseCssColor('rgb(0, 0, 0)'), [0, 0, 0, 1])
    assert.deepStrictEqual(
      parseCssColor('rgba(255, 0, 0, 0.5)'),
      [255, 0, 0, 0.5],
    )
    assert.strictEqual(parseCssColor('oklch(0.5 0.1 200)'), null)
  })

  it('computes WCAG ratios', () => {
    assert.strictEqual(contrastRatio([0, 0, 0], [255, 255, 255]), 21)
    assert.strictEqual(contrastRatio([255, 255, 255], [255, 255, 255]), 1)
    assert.strictEqual(contrastRatio([118, 118, 118], [255, 255, 255]), 4.54)
  })

  it('blends translucent colours over the background', () => {
    assert.deepStrictEqual(
      composite([0, 0, 0, 0.5], [255, 255, 255, 1]),
      [127.5, 127.5, 127.5, 1],
    )
  })

  it('classifies large text', () => {
    assert.strictEqual(isLargeText(24, 400), true)
    assert.strictEqual(isLargeText(19, 700), true)
    assert.strictEqual(isLargeText(19, 400), false)
  })

  it('injects into a page as self-contained source', () => {
    assert.strictEqual(typeof collectContrast.toString(), 'string')
    assert.match(collectContrast.toString(), /^function collectContrast\(\)/)
  })
})

describe('collectContrast in a page', () => {
  let browser: Browser | undefined
  let page: Page
  beforeAll(async () => {
    browser = await chromium.launch()
    page = await browser.newPage()
  }, 60_000)
  afterAll(async () => {
    await browser?.close()
  })

  const collect = async (html: string) => {
    await page.setContent(`<body style="background:#fff">${html}</body>`)
    await page.addScriptTag({
      content: `globalThis.__collect = ${collectContrast.toString()}`,
    })
    return page.evaluate(() =>
      (
        globalThis as unknown as { __collect: () => Array<ContrastRow> }
      ).__collect(),
    )
  }

  it('marks text under element or ancestor opacity for sampling', async () => {
    const own = await collect('<p style="color:#000;opacity:0.2">Faded</p>')
    assert.strictEqual(own[0]?.ratio, 21)
    assert.strictEqual(own[0]?.needsSample, true)
    const ancestor = await collect(
      '<div style="opacity:0.5"><div style="background:#fff"><p style="color:#000">Faded</p></div></div>',
    )
    assert.strictEqual(ancestor[0]?.needsSample, true)
    const plain = await collect('<p style="color:#000">Plain</p>')
    assert.strictEqual(plain[0]?.needsSample, false)
  })

  it('measures form-control values and placeholders', async () => {
    const rows = await collect(
      '<input value="Read only" readonly style="color:#000;background:#fff">' +
        '<input placeholder="Search" style="background:#fff">' +
        '<style>input::placeholder{color:#767676}</style>',
    )
    const value = rows.find((row) => row.example?.text === 'Read only')
    const placeholder = rows.find((row) => row.kind === 'placeholder')
    assert.strictEqual(value?.ratio, 21)
    assert.strictEqual(placeholder?.foreground, '#767676')
    assert.strictEqual(placeholder?.ratio, 4.54)
  })
})

describe('diffRgba', () => {
  const pixels = (...colours: Array<Array<number>>) =>
    new Uint8ClampedArray(colours.flat())

  it('counts pixels past the threshold and paints them red', () => {
    const a = pixels([255, 255, 255, 255], [0, 0, 0, 255])
    const b = pixels([255, 255, 255, 255], [255, 255, 255, 255])
    const out = new Uint8ClampedArray(8)
    assert.strictEqual(diffRgba(a, b, out, 2, 1, 0.01), 1)
    assert.deepStrictEqual([...out.slice(4)], [255, 0, 0, 255])
  })

  it('ignores a shift below the threshold', () => {
    const a = pixels([100, 100, 100, 255])
    const b = pixels([101, 100, 100, 255])
    assert.strictEqual(diffRgba(a, b, new Uint8ClampedArray(4), 1, 1, 0.01), 0)
  })

  it('treats fully transparent pixels as white', () => {
    const a = pixels([0, 0, 0, 0])
    const b = pixels([255, 255, 255, 255])
    assert.strictEqual(diffRgba(a, b, new Uint8ClampedArray(4), 1, 1, 0.01), 0)
  })
})

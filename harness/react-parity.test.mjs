import assert from 'node:assert/strict'
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { after, test } from 'node:test'

import { packageRoot } from './fixtures-root.mjs'
import {
  checkReactParity,
  recordedCssImports,
  renderReactExamples,
  suffixExampleIds,
} from './react-parity.mjs'

const scratch = mkdtempSync(join(tmpdir(), 'react-parity-'))
after(() => rmSync(scratch, { recursive: true, force: true }))

let counter = 0

/** A scratch module dir where `react` and `react-dom` resolve to the real ones. */
function makeModuleDir() {
  const moduleDir = join(scratch, `mod-${(counter += 1)}`)
  mkdirSync(join(moduleDir, 'node_modules'), { recursive: true })
  for (const name of ['react', 'react-dom']) {
    symlinkSync(
      join(packageRoot, 'node_modules', name),
      join(moduleDir, 'node_modules', name),
    )
  }
  return moduleDir
}

/** A fake built `@pathableai/react` in the module dir; `css` makes it import CSS. */
function makePackage(moduleDir, { css = false } = {}) {
  const pkg = join(moduleDir, 'node_modules', '@pathableai', 'react')
  mkdirSync(join(pkg, 'dist'), { recursive: true })
  writeFileSync(
    join(pkg, 'package.json'),
    JSON.stringify({
      name: '@pathableai/react',
      type: 'module',
      exports: { '.': { import: './dist/index.js' } },
    }),
  )
  writeFileSync(join(pkg, 'dist', 'style.css'), '.x { color: red }')
  writeFileSync(
    join(pkg, 'dist', 'index.js'),
    `${css ? "import './style.css'\n" : ''}import { createElement, useId } from 'react'
export function Box({ children }) {
  return createElement('div', { className: 'box' }, children)
}
export function FixedId() {
  return createElement('p', { id: 'fixed' }, 'Hi')
}
export function Labelled({ title }) {
  const id = useId()
  return createElement(
    'section',
    { 'aria-labelledby': id },
    createElement('h2', { id }, title),
  )
}
`,
  )
}

/** Writes a one-folder fixtures root and runs the parity check on it. */
async function run(example, html, options = {}) {
  const root = join(scratch, `root-${(counter += 1)}`)
  mkdirSync(join(root, 'thing'), { recursive: true })
  if (example !== null) writeFileSync(join(root, 'thing', 'state.jsx'), example)
  if (html !== null) writeFileSync(join(root, 'thing', 'state.html'), html)
  return checkReactParity(['thing'], {
    root,
    moduleDir: makeModuleDir(),
    packageBuilt: true,
    ...options,
  })
}

test('a matching example passes, once and twice in one tree', async () => {
  const moduleDir = makeModuleDir()
  makePackage(moduleDir)
  const result = await run(
    `import { Labelled } from '@pathableai/react'
<Labelled title="Title" />`,
    '<section aria-labelledby="t"><h2 id="t">Title</h2></section>',
    { moduleDir, packageBuilt: undefined },
  )
  assert.deepEqual(result.errors, [])
  assert.equal(result.checked, 1)
})

test('attribute and class order, comments and whitespace pass', async () => {
  const result = await run(
    `<p data-b="2" className="y x" data-a="1">Hello   world</p>`,
    `<!-- note --><p data-a="1" class="x y" data-b="2">
      Hello world
    </p>`,
  )
  assert.deepEqual(result.errors, [])
})

test('a single inline root passes once and twice in one tree', async () => {
  // Fixture files end in a newline, as Prettier writes them.
  const result = await run(
    '<button type="button">Go</button>',
    '<button type="button">Go</button>\n',
  )
  assert.deepEqual(result.errors, [])
})

test('a hoisted image preload with a matching img is dropped', async () => {
  const html = '<p><img src="/a.jpg" alt="" /></p>'
  const once = await run(html, html)
  assert.deepEqual(once.errors, [])
})

test('a preload link with no matching img is kept and fails', async () => {
  const { errors } = await run(
    '<><link rel="preload" as="image" href="/a.jpg" /><p>Hi</p></>',
    '<p>Hi</p>',
  )
  assert.ok(errors.length > 0)
  assert.match(errors[0], /rendered markup differs/u)
})

test('an extra wrapper fails with a readable diff', async () => {
  const { errors } = await run('<div><p>Hi</p></div>', '<p>Hi</p>')
  assert.equal(errors.length, 2)
  assert.match(errors[0], /^thing\/state\.jsx: rendered markup differs/u)
  assert.match(errors[0], /--- diff \(- fixture, \+ rendered\)/u)
  assert.match(errors[0], /^\+ {1}<div>/mu)
})

test('a wrong class fails', async () => {
  const { errors } = await run(
    '<p className="pathable-b">Hi</p>',
    '<p class="pathable-a">Hi</p>',
  )
  assert.match(errors[0], /rendered markup differs/u)
})

test('different text fails', async () => {
  const { errors } = await run('<p>Hello</p>', '<p>Goodbye</p>')
  assert.match(errors[0], /rendered (markup|text) differs/u)
})

test('a style attribute fails', async () => {
  const { errors } = await run(
    '<p style={{ color: "red" }}>Hi</p>',
    '<p>Hi</p>',
  )
  assert.match(errors[0], /rendered markup differs/u)
})

test('a dangling ID reference fails', async () => {
  const { errors } = await run(
    '<p aria-describedby="missing">Hi</p>',
    '<p aria-describedby="missing">Hi</p>',
  )
  assert.ok(errors.length > 0)
  assert.match(errors[0], /refers to an id that is not in the markup/u)
})

test('a literal ID and its reference pass once and twice', async () => {
  const html = '<section aria-labelledby="h"><h2 id="h">Title</h2></section>'
  const result = await run(
    '<section aria-labelledby="h"><h2 id="h">Title</h2></section>',
    html,
  )
  assert.deepEqual(result.errors, [])
})

test('a literal reference to an ID the example does not write is kept', async () => {
  const { errors } = await run(
    '<p id="mine" aria-describedby="other">Hi</p>',
    '<p id="mine" aria-describedby="other">Hi</p>',
  )
  assert.ok(errors.length > 0)
  assert.match(errors[0], /refers to an id that is not in the markup/u)
})

test('an ID a component renders still fails when rendered twice', async () => {
  const moduleDir = makeModuleDir()
  makePackage(moduleDir)
  const { errors } = await run(
    `import { FixedId } from '@pathableai/react'
<FixedId />`,
    '<p id="fixed">Hi</p>',
    { moduleDir, packageBuilt: undefined },
  )
  assert.equal(errors.length, 1)
  assert.match(errors[0], /rendered twice in one tree.*Duplicate id "fixed"/su)
})

test('an example with format errors reports them and is not rendered', async () => {
  const { errors, checked } = await run('const x = 1;\n<p>Hi</p>', '<p>Hi</p>')
  assert.equal(checked, 0)
  assert.match(errors[0], /thing\/state\.jsx: has `const x = 1;`/u)
})

test('an example without a fixture fails in the reader', async () => {
  await assert.rejects(
    run('<p>Hi</p>', null),
    /Cannot read 1 fixture\(s\):\n.*thing\/state\.jsx: no matching state\.html fixture beside it/su,
  )
})

test('renderReactExamples renders the records it is given, not the folders on disk', async () => {
  const moduleDir = makeModuleDir()
  makePackage(moduleDir)
  const root = join(scratch, `root-${(counter += 1)}`)
  mkdirSync(join(root, 'ghost'), { recursive: true })
  writeFileSync(join(root, 'ghost', 'state.html'), '<p>from disk</p>')
  writeFileSync(
    join(root, 'ghost', 'state.jsx'),
    `import { Box } from '@pathableai/react'
<Box>from disk</Box>`,
  )
  // `phantom` is not on disk under `root`, so only the records can render it.
  const records = [
    {
      folder: 'phantom',
      fixtures: new Map([
        ['state', { source: '<div class="box">from records</div>' }],
      ]),
      examples: new Map([
        [
          'state',
          {
            source: `import { Box } from '@pathableai/react'
<Box>from records</Box>`,
          },
        ],
      ]),
    },
  ]
  const result = await renderReactExamples(['phantom'], {
    records,
    root,
    moduleDir,
    packageBuilt: undefined,
  })
  assert.deepEqual(result.errors, [])
  assert.equal(result.checked, 1)
  assert.deepEqual(
    result.rendered.map(({ where, html }) => ({ where, html })),
    [
      {
        where: 'phantom/state.jsx',
        html: '<div class="box">from records</div>',
      },
    ],
  )
  const ignored = await renderReactExamples(['ghost'], {
    records,
    root,
    moduleDir,
    packageBuilt: undefined,
  })
  assert.deepEqual(ignored.rendered, [])
})

test('with no examples the check passes and renders nothing', async () => {
  const result = await run(null, '<p>Hi</p>')
  assert.deepEqual(result, {
    checked: 0,
    errors: [],
    cssImports: [],
    rendered: [],
  })
})

test('with examples and no built package it names the build', async () => {
  const { errors } = await run('<p>Hi</p>', '<p>Hi</p>', {
    packageBuilt: undefined,
  })
  assert.equal(errors.length, 1)
  assert.match(errors[0], /pnpm --filter @pathableai\/react build/u)
})

test('the CLI says so when there is nothing to check', async () => {
  const { spawnSync } = await import('node:child_process')
  const root = join(scratch, 'empty-root')
  mkdirSync(join(root, 'thing'), { recursive: true })
  writeFileSync(join(root, 'thing', 'state.html'), '<p>Hi</p>')
  const result = spawnSync(
    process.execPath,
    [join(packageRoot, 'react-parity.mjs'), '--fixtures', root],
    { encoding: 'utf8' },
  )
  assert.equal(result.status, 0)
  assert.match(result.stdout, /no React examples; nothing to check/u)
})

test('a component that throws is reported per example and the rest are checked', async () => {
  const moduleDir = makeModuleDir()
  makePackage(moduleDir)
  const pkg = join(moduleDir, 'node_modules', '@pathableai', 'react')
  writeFileSync(
    join(pkg, 'dist', 'index.js'),
    `export function Boom() { throw new Error('boom') }
export function Fine() { return 'ok' }
`,
  )
  const root = join(scratch, `root-${(counter += 1)}`)
  mkdirSync(join(root, 'thing'), { recursive: true })
  writeFileSync(
    join(root, 'thing', 'a.jsx'),
    `import { Boom } from '@pathableai/react'\n<Boom />`,
  )
  writeFileSync(
    join(root, 'thing', 'b.jsx'),
    `import { Fine } from '@pathableai/react'\n<Fine />`,
  )
  writeFileSync(join(root, 'thing', 'a.html'), '<p>Hi</p>')
  writeFileSync(join(root, 'thing', 'b.html'), 'ok')
  const result = await checkReactParity(['thing'], {
    root,
    moduleDir,
    packageBuilt: undefined,
  })
  assert.deepEqual(result.errors, ['thing/a.jsx: cannot render: boom'])
  assert.equal(result.checked, 2)
  assert.deepEqual(
    result.rendered.map(({ where }) => where),
    ['thing/b.jsx'],
  )
})

test('rendering with no visitor still reports an example that throws', async () => {
  const moduleDir = makeModuleDir()
  makePackage(moduleDir)
  writeFileSync(
    join(moduleDir, 'node_modules', '@pathableai', 'react', 'dist', 'index.js'),
    `export function Boom() { throw new Error('boom') }\n`,
  )
  const root = join(scratch, `root-${(counter += 1)}`)
  mkdirSync(join(root, 'thing'), { recursive: true })
  writeFileSync(
    join(root, 'thing', 'a.jsx'),
    `import { Boom } from '@pathableai/react'\n<Boom />`,
  )
  writeFileSync(join(root, 'thing', 'a.html'), '<p>x</p>')
  const result = await renderReactExamples(['thing'], {
    root,
    moduleDir,
    packageBuilt: undefined,
  })
  assert.deepEqual(result.errors, ['thing/a.jsx: cannot render: boom'])
  assert.deepEqual(result.rendered, [])
})

test('CSS a package imports is recorded, not a failure', async () => {
  const moduleDir = makeModuleDir()
  makePackage(moduleDir, { css: true })
  const result = await run(
    `import { Box } from '@pathableai/react'
<Box>Hi</Box>`,
    '<div class="box">Hi</div>',
    { moduleDir, packageBuilt: undefined },
  )
  assert.deepEqual(result.errors, [])
  assert.equal(result.checked, 1)
  assert.ok(result.cssImports.some((url) => url.endsWith('/dist/style.css')))
  assert.deepEqual(result.cssImports, recordedCssImports())
})

test('suffixExampleIds suffixes a written id and the references to it', () => {
  const out = suffixExampleIds(
    '<><h2 id="h">T</h2><p aria-labelledby="h">x</p></>',
    'a',
  )
  assert.match(out, /id="h-a"/u)
  assert.match(out, /aria-labelledby="h-a"/u)
})

test('suffixExampleIds keeps a reference to an id the example does not write', () => {
  const out = suffixExampleIds(
    '<><p id="mine" aria-describedby="other">x</p></>',
    'a',
  )
  assert.match(out, /id="mine-a"/u)
  assert.match(out, /aria-describedby="other"/u)
})

test('suffixExampleIds suffixes each own token of a multi-token reference', () => {
  const out = suffixExampleIds(
    '<><i id="a1" /><i id="b1" /><p aria-labelledby="a1 other b1">x</p></>',
    'z',
  )
  assert.match(out, /aria-labelledby="a1-z other b1-z"/u)
})

test('suffixExampleIds suffixes htmlFor, popoverTarget and a fragment href', () => {
  const out = suffixExampleIds(
    '<><input id="f" /><label htmlFor="f">L</label><div id="p" /><button popoverTarget="p">B</button><a href="#f">Go</a><a href="#elsewhere">No</a></>',
    'b',
  )
  assert.match(out, /htmlFor="f-b"/u)
  assert.match(out, /popoverTarget="p-b"/u)
  assert.match(out, /href="#f-b"/u)
  assert.match(out, /href="#elsewhere"/u)
})

test('suffixExampleIds keeps single quotes', () => {
  const out = suffixExampleIds(
    "<><i id='x' /><p aria-labelledby='x'>t</p></>",
    'a',
  )
  assert.match(out, /id='x-a'/u)
  assert.match(out, /aria-labelledby='x-a'/u)
})

test('suffixExampleIds suffixes the own IDs a state prop names, as a string or a list', () => {
  const out = suffixExampleIds(
    `<Accordion defaultExpanded="one" expanded={['one', 'other']}>
  <AccordionItem id="one" heading="One">x</AccordionItem>
</Accordion>`,
    'a',
  )
  assert.ok(out.includes('defaultExpanded="one-a"'), out)
  assert.ok(out.includes("expanded={['one-a', 'other']}"), out)
  assert.ok(out.includes('id="one-a"'), out)
})

test('suffixExampleIds suffixes an own id in an object id property', () => {
  const out = suffixExampleIds(
    `<Nav sections={[{ id: 'x-apply', label: 'How to apply' }]}>
  <h2 id="x-apply">How to apply</h2>
</Nav>`,
    'a',
  )
  assert.ok(out.includes("{ id: 'x-apply-a', label: 'How to apply' }"), out)
  assert.ok(out.includes('<h2 id="x-apply-a">'), out)
})

test('suffixExampleIds keeps an object id property naming no own id', () => {
  const out = suffixExampleIds(
    `<Nav sections={[{ id: 'missing' }]}><h2 id="mine">T</h2></Nav>`,
    'a',
  )
  assert.ok(out.includes("{ id: 'missing' }"), out)
  assert.ok(out.includes('id="mine-a"'), out)
})

test('suffixExampleIds keeps a non-id property equal to an own id', () => {
  const out = suffixExampleIds(
    `<Nav sections={[{ label: 'apply' }]}><h2 id="apply">T</h2></Nav>`,
    'a',
  )
  assert.ok(out.includes("{ label: 'apply' }"), out)
  assert.ok(out.includes('id="apply-a"'), out)
})

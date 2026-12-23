import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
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
import { checkReactCss } from './react-css.mjs'

const scratch = mkdtempSync(join(tmpdir(), 'react-css-'))
after(() => rmSync(scratch, { recursive: true, force: true }))

let counter = 0

const manifest = {
  modules: [
    { name: 'base', file: 'base.css', classes: [], requires: [] },
    { name: 'utilities', file: 'utilities.css', classes: [], requires: [] },
    {
      name: 'button',
      file: 'button.css',
      classes: ['pathable-button'],
      requires: [],
    },
    {
      name: 'card',
      file: 'card.css',
      classes: ['pathable-card'],
      requires: ['button'],
    },
  ],
}

/** A scratch module dir with real `react` and a fake built styles package. */
function makeModuleDir() {
  const moduleDir = join(scratch, `mod-${(counter += 1)}`)
  const modules = join(moduleDir, 'node_modules')
  mkdirSync(modules, { recursive: true })
  for (const name of ['react', 'react-dom']) {
    symlinkSync(join(packageRoot, 'node_modules', name), join(modules, name))
  }
  const styles = join(modules, '@pathableai', 'styles')
  mkdirSync(join(styles, 'dist', 'css'), { recursive: true })
  writeFileSync(
    join(styles, 'package.json'),
    JSON.stringify({
      name: '@pathableai/styles',
      exports: { './css/*': './dist/css/*' },
    }),
  )
  writeFileSync(
    join(styles, 'dist', 'css', 'manifest.json'),
    JSON.stringify(manifest),
  )
  for (const { file } of manifest.modules) {
    writeFileSync(join(styles, 'dist', 'css', file), '')
  }
  writeFileSync(join(styles, 'dist', 'styles.css'), '')
  writeFileSync(join(styles, 'dist', 'utilities.css'), '')
  return moduleDir
}

/** A root stylesheet importing `files` of the styles package, in order. */
const rootSheet = (files) =>
  files.map((file) => `@import '@pathableai/styles/css/${file}';\n`).join('')

const rootFiles = ['base.css', 'button.css', 'card.css', 'utilities.css']

/**
 * A fake built `@pathableai/react`: `files` maps dist paths to source, and
 * `stylesheet` is the text of its root stylesheet.
 */
function makePackage(moduleDir, files, stylesheet = rootSheet(rootFiles)) {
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
  writeFileSync(join(pkg, 'styles.css'), stylesheet)
  for (const [name, source] of Object.entries(files)) {
    writeFileSync(join(pkg, 'dist', name), source)
  }
}

const css = (file) => `import '@pathableai/styles/css/${file}'\n`

/** A component rendering `className`, importing `imports` as CSS. */
const component = (name, className, imports = []) =>
  `${imports.map(css).join('')}import { createElement } from 'react'
export function ${name}() {
  return createElement('p', { className: '${className}' }, 'x')
}
`

/** Builds a fake package from `files`, then checks one example against it. */
async function run(files, example, { stylesheet, ...extra } = {}) {
  const moduleDir = makeModuleDir()
  makePackage(moduleDir, files, stylesheet)
  const root = join(scratch, `root-${(counter += 1)}`)
  mkdirSync(join(root, 'thing'), { recursive: true })
  writeFileSync(join(root, 'thing', 'state.jsx'), example)
  writeFileSync(join(root, 'thing', 'state.html'), '<p>x</p>')
  return checkReactCss(['thing'], { root, moduleDir, manifest, ...extra })
}

const useExample = (name) => `import { ${name} } from '@pathableai/react'
<${name} />`

const only = (file) =>
  `imports ${file}; component CSS comes only from the root stylesheet`

test('a component that imports no CSS passes', async () => {
  const result = await run(
    { 'index.js': component('Button', 'pathable-button') },
    useExample('Button'),
  )
  assert.deepEqual(result, { checked: 1, errors: [], examples: 1 })
})

test('a component importing per-component CSS fails, needed or not', async () => {
  const { errors } = await run(
    {
      'index.js': component('Button', 'pathable-button', [
        'button.css',
        'card.css',
      ]),
    },
    useExample('Button'),
  )
  assert.deepEqual(errors, [
    `Button: ${only('button.css')}`,
    `Button: ${only('card.css')}`,
  ])
})

test('CSS imported by another module a component reaches fails', async () => {
  const { errors } = await run(
    {
      'index.js': `export { Card } from './card.js'\n`,
      'button.js': css('button.css'),
      'card.js': `import './button.js'\n${component('Card', 'pathable-card')}`,
    },
    useExample('Card'),
  )
  assert.deepEqual(errors, [`Card: ${only('button.css')}`])
})

const stylesheetErrors = async (files) =>
  (
    await run(
      { 'index.js': component('Card', 'pathable-card') },
      useExample('Card'),
      { stylesheet: rootSheet(files) },
    )
  ).errors

test('a root stylesheet missing a module fails, naming what needs it', async () => {
  const errors = await stylesheetErrors([
    'base.css',
    'card.css',
    'utilities.css',
  ])
  assert.deepEqual(errors, [
    'styles.css: does not import @pathableai/styles/css/button.css',
    'thing/state.jsx: Card: button.css is needed by a module the example uses requires it but the root stylesheet does not import it',
  ])
})

test('a root stylesheet out of manifest order fails', async () => {
  const errors = await stylesheetErrors([
    'base.css',
    'card.css',
    'button.css',
    'utilities.css',
  ])
  assert.deepEqual(errors, [
    'styles.css: imports @pathableai/styles/css/card.css where the styles manifest order puts @pathableai/styles/css/button.css',
  ])
})

test('a root stylesheet with utilities before the components fails', async () => {
  const errors = await stylesheetErrors([
    'base.css',
    'utilities.css',
    'button.css',
    'card.css',
  ])
  assert.equal(errors.length, 1)
  assert.match(errors[0], /^styles\.css: imports .*utilities\.css where/u)
})

test('a root stylesheet importing a module twice or another file fails', async () => {
  const errors = await stylesheetErrors([...rootFiles, 'card.css', 'x.css'])
  assert.deepEqual(errors, [
    'styles.css: imports @pathableai/styles/css/card.css more than once',
    'styles.css: imports @pathableai/styles/css/x.css, which is not base, utilities or a component module of the styles manifest',
  ])
})

test('a component importing base CSS fails naming both', async () => {
  const { errors } = await run(
    {
      'index.js': component('Button', 'pathable-button', ['base.css']),
    },
    useExample('Button'),
  )
  assert.deepEqual(errors, [
    'Button: imports base.css; base and utility CSS come only from the root stylesheet',
  ])
})

test('a component importing utility CSS fails naming both', async () => {
  const { errors } = await run(
    {
      'index.js': component('Button', 'pathable-button', ['utilities.css']),
    },
    useExample('Button'),
  )
  assert.deepEqual(errors, [
    'Button: imports utilities.css; base and utility CSS come only from the root stylesheet',
  ])
})

test('examples of a component needing different files pass', async () => {
  const moduleDir = makeModuleDir()
  makePackage(moduleDir, {
    'index.js': `import { createElement } from 'react'
export function Box({ card }) {
  return createElement('p', { className: card ? 'pathable-card' : 'pathable-button' }, 'x')
}
`,
  })
  const root = join(scratch, `root-${(counter += 1)}`)
  mkdirSync(join(root, 'thing'), { recursive: true })
  writeFileSync(
    join(root, 'thing', 'plain.jsx'),
    `import { Box } from '@pathableai/react'\n<Box />`,
  )
  writeFileSync(
    join(root, 'thing', 'card.jsx'),
    `import { Box } from '@pathableai/react'\n<Box card />`,
  )
  writeFileSync(join(root, 'thing', 'plain.html'), '<p>x</p>')
  writeFileSync(join(root, 'thing', 'card.html'), '<p>x</p>')
  const result = await checkReactCss(['thing'], { root, moduleDir, manifest })
  assert.deepEqual(result, { checked: 2, errors: [], examples: 2 })
})

test('with no examples the check passes and renders nothing', async () => {
  const root = join(scratch, `root-${(counter += 1)}`)
  mkdirSync(join(root, 'thing'), { recursive: true })
  writeFileSync(join(root, 'thing', 'state.html'), '<p>Hi</p>')
  const result = await checkReactCss(['thing'], {
    root,
    moduleDir: makeModuleDir(),
    manifest,
  })
  assert.deepEqual(result, { checked: 0, errors: [], examples: 0 })
})

test('the CLI says so when there is nothing to check', () => {
  const root = join(scratch, 'empty-root')
  mkdirSync(join(root, 'thing'), { recursive: true })
  writeFileSync(join(root, 'thing', 'state.html'), '<p>Hi</p>')
  const result = spawnSync(
    process.execPath,
    [join(packageRoot, 'react-css.mjs'), '--fixtures', root],
    { encoding: 'utf8' },
  )
  assert.equal(result.status, 0)
  assert.match(result.stdout, /no React examples; nothing to check/u)
})

test('an example whose component throws is skipped, not a rejection', async () => {
  const moduleDir = makeModuleDir()
  makePackage(moduleDir, {
    'index.js': `${component('Button', 'pathable-button')}export function Boom() { throw new Error('boom') }\n`,
  })
  const root = join(scratch, `root-${(counter += 1)}`)
  mkdirSync(join(root, 'thing'), { recursive: true })
  writeFileSync(
    join(root, 'thing', 'a.jsx'),
    `import { Boom } from '@pathableai/react'\n<Boom />`,
  )
  writeFileSync(join(root, 'thing', 'a.html'), '<p>x</p>')
  writeFileSync(join(root, 'thing', 'b.jsx'), useExample('Button'))
  writeFileSync(join(root, 'thing', 'b.html'), '<p>x</p>')
  const result = await checkReactCss(['thing'], { root, moduleDir, manifest })
  assert.deepEqual(result, { checked: 1, errors: [], examples: 2 })
})

test('examples that all fail to render pass without claiming there are none', async () => {
  const moduleDir = makeModuleDir()
  makePackage(moduleDir, {
    'index.js': 'export function A() { return null }\n',
  })
  const root = join(scratch, `root-${(counter += 1)}`)
  mkdirSync(join(root, 'thing'), { recursive: true })
  writeFileSync(join(root, 'thing', 'state.jsx'), 'const x = 1;\n<p>Hi</p>')
  writeFileSync(join(root, 'thing', 'state.html'), '<p>Hi</p>')
  const result = await checkReactCss(['thing'], { root, moduleDir, manifest })
  assert.deepEqual(result, { checked: 0, errors: [], examples: 1 })
})

const internalClasses = new Map([
  ['internal/widget.css', new Set(['pathable-widget'])],
])

/** A component rendering `className` and importing the internal stylesheet. */
const internalComponent = (name, className, imports = []) =>
  `import '@pathableai/styles/dist/internal/widget.css'\n${component(name, className, imports)}`

/** Writes the internal stylesheet into the fake styles package of a run. */
async function runInternal(files, example) {
  const moduleDir = makeModuleDir()
  const internalDir = join(
    moduleDir,
    'node_modules',
    '@pathableai',
    'styles',
    'dist',
    'internal',
  )
  mkdirSync(internalDir, { recursive: true })
  writeFileSync(join(internalDir, 'widget.css'), '.pathable-widget {}')
  const stylesPackage = join(
    moduleDir,
    'node_modules',
    '@pathableai',
    'styles',
    'package.json',
  )
  writeFileSync(
    stylesPackage,
    JSON.stringify({
      name: '@pathableai/styles',
      exports: { './css/*': './dist/css/*', './dist/*': './dist/*' },
    }),
  )
  makePackage(moduleDir, files)
  const root = join(scratch, `root-${(counter += 1)}`)
  mkdirSync(join(root, 'thing'), { recursive: true })
  writeFileSync(join(root, 'thing', 'state.jsx'), example)
  writeFileSync(join(root, 'thing', 'state.html'), '<p>x</p>')
  return checkReactCss(['thing'], {
    root,
    moduleDir,
    manifest,
    internalClasses,
  })
}

test('a component importing the internal stylesheet its classes need passes', async () => {
  const { errors } = await runInternal(
    { 'index.js': internalComponent('Widget', 'pathable-widget') },
    useExample('Widget'),
  )
  assert.deepEqual(errors, [])
})

test('a component omitting the internal stylesheet its classes need fails', async () => {
  const { errors } = await runInternal(
    { 'index.js': component('Widget', 'pathable-widget') },
    useExample('Widget'),
  )
  assert.equal(errors.length, 1)
  assert.match(
    errors[0],
    /Widget: internal\/widget\.css is needed by pathable-widget but no component/u,
  )
})

test('a component importing an internal stylesheet nobody needs still fails', async () => {
  const { errors } = await runInternal(
    { 'index.js': internalComponent('Widget', 'other') },
    useExample('Widget'),
  )
  assert.deepEqual(errors, [
    'Widget: imports internal/widget.css, which none of its examples need',
  ])
})

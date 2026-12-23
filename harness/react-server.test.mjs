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
import { dirname, join } from 'node:path'
import process from 'node:process'
import { after, test } from 'node:test'

import { packageRoot } from './fixtures-root.mjs'
import { checkReactServer } from './react-server.mjs'

const scratch = mkdtempSync(join(tmpdir(), 'react-server-'))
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

/** A fake built `@pathableai/react`: `files` maps dist paths to source. */
function makePackage(moduleDir, files) {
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
  for (const [name, source] of Object.entries(files)) {
    mkdirSync(dirname(join(pkg, 'dist', name)), { recursive: true })
    writeFileSync(join(pkg, 'dist', name), source)
  }
}

/** Builds a fake package from `files`, then checks one example against it. */
async function run(files, example, options = {}) {
  const moduleDir = makeModuleDir()
  makePackage(moduleDir, files)
  const root = join(scratch, `root-${(counter += 1)}`)
  mkdirSync(join(root, 'thing'), { recursive: true })
  writeFileSync(join(root, 'thing', 'state.jsx'), example)
  writeFileSync(join(root, 'thing', 'state.html'), '<p>x</p>')
  // No module may hold client code unless a test says so.
  return checkReactServer(['thing'], {
    root,
    moduleDir,
    allowedClientModules: [],
    checkClientModuleSet: false,
    ...options,
  })
}

const useExample = (name) => `import { ${name} } from '@pathableai/react'
<${name} />`

test('a component using a state hook fails naming it and useState', async () => {
  const { errors } = await run(
    {
      'index.js': `import React from 'react'
export function Counter() {
  const [n] = React.useState(0)
  return React.createElement('p', null, n)
}
`,
    },
    useExample('Counter'),
  )
  assert.equal(errors.length, 1)
  assert.match(errors[0], /^thing\/state\.jsx: Counter: .*useState/u)
})

test('a component using an effect fails naming it and useEffect', async () => {
  const { errors } = await run(
    {
      'index.js': `import React from 'react'
export function Ticker() {
  React.useEffect(() => {}, [])
  return React.createElement('p', null, 'x')
}
`,
    },
    useExample('Ticker'),
  )
  assert.equal(errors.length, 1)
  assert.match(errors[0], /^thing\/state\.jsx: Ticker: .*useEffect/u)
})

test('a component in a use client module fails naming it and the module', async () => {
  const { errors } = await run(
    {
      'index.js': `export { Counter } from './counter.js'\n`,
      'counter.js': `'use client'
import { createElement } from 'react'
export function Counter() {
  return createElement('p', null, 'x')
}
`,
    },
    useExample('Counter'),
  )
  assert.ok(
    errors.includes(
      "thing/state.jsx: Counter: 'use client' directive in dist/counter.js",
    ),
    errors.join('\n'),
  )
})

test('a double-quoted use client directive after another directive fails', async () => {
  const { errors } = await run(
    {
      'index.js': `import { Inner as Counter } from './inner.js'
export { Counter }
`,
      'inner.js': `"use strict"
"use client"
export function Inner() { return null }
`,
    },
    useExample('Counter'),
  )
  assert.match(errors[0], /Counter: 'use client' directive in dist\/inner\.js/u)
})

test('a minified local name is reported by its public name', async () => {
  const { errors } = await run(
    {
      'index.js': `import { createElement } from 'react'
function o() {
  return createElement('button', { onClick() {} }, 'x')
}
export { o as Counter }
`,
    },
    useExample('Counter'),
  )
  assert.equal(errors.length, 1)
  assert.match(errors[0], /^thing\/state\.jsx: Counter: Event handlers/u)
})

test('two imported names report the detected one when it is public', async () => {
  const { errors } = await run(
    {
      'index.js': `import { createElement } from 'react'
export function Wrapper({ children }) {
  return createElement('div', null, children)
}
export function Click() {
  return createElement('button', { onClick() {} }, 'x')
}
`,
    },
    `import { Wrapper, Click } from '@pathableai/react'
<Wrapper><Click /></Wrapper>`,
  )
  assert.equal(errors.length, 1)
  assert.match(errors[0], /^thing\/state\.jsx: Click: Event handlers/u)
})

test('two imported names with minified locals report both and the detected one', async () => {
  const { errors } = await run(
    {
      'index.js': `import { createElement } from 'react'
function a({ children }) {
  return createElement('div', null, children)
}
function b() {
  return createElement('button', { onClick() {} }, 'x')
}
export { a as Wrapper, b as Click }
`,
    },
    `import { Wrapper, Click } from '@pathableai/react'
<Wrapper><Click /></Wrapper>`,
  )
  assert.equal(errors.length, 1)
  assert.match(
    errors[0],
    /^thing\/state\.jsx: Wrapper or Click \(b\): Event handlers/u,
  )
})

test('a use client module imported by the defining module fails', async () => {
  const { errors } = await run(
    {
      'index.js': `export { Counter } from './counter.js'\n`,
      'counter.js': `import './helper.js'
import { createElement } from 'react'
export function Counter() { return createElement('p', null, 'x') }
`,
      'helper.js': `'use client'\nexport const helper = 1\n`,
    },
    useExample('Counter'),
  )
  assert.ok(
    errors.includes(
      "thing/state.jsx: Counter: 'use client' directive in dist/helper.js",
    ),
    errors.join('\n'),
  )
})

test('a component putting onClick on a host element fails naming it', async () => {
  const { errors } = await run(
    {
      'index.js': `import { createElement } from 'react'
export function Click() {
  return createElement('button', { onClick() {} }, 'x')
}
`,
    },
    useExample('Click'),
  )
  assert.equal(errors.length, 1)
  assert.match(errors[0], /^thing\/state\.jsx: Click: Event handlers/u)
})

test('a component using useId passes', async () => {
  const result = await run(
    {
      'index.js': `import React from 'react'
export function Labelled() {
  const id = React.useId()
  return React.createElement('h2', { id }, 'Title')
}
`,
    },
    useExample('Labelled'),
  )
  assert.deepEqual(result, { checked: 1, errors: [] })
})

test('console output during render does not break the result', async () => {
  const result = await run(
    {
      'index.js': `import React from 'react'
export function Chatty() {
  console.log('hello from render')
  return React.createElement('p', null, 'x')
}
`,
    },
    useExample('Chatty'),
  )
  assert.deepEqual(result, { checked: 1, errors: [] })
})

test('a named import of useState fails at load naming the module', async () => {
  const { errors } = await run(
    {
      'index.js': `import { useState } from 'react'
export function Counter() {
  useState(0)
  return null
}
`,
    },
    useExample('Counter'),
  )
  assert.equal(errors.length, 1)
  assert.match(
    errors[0],
    /^thing\/state\.jsx: Counter: cannot load under the react-server condition: dist\/index\.js: .*useState/u,
  )
})

test('a use client module the component does not reach does not fail', async () => {
  const result = await run(
    {
      'index.js': `export { Plain } from './plain.js'\nexport { Counter } from './counter.js'\n`,
      'plain.js': `import { createElement } from 'react'
export function Plain() { return createElement('p', null, 'x') }
`,
      'counter.js': `'use client'
export function Counter() { return null }
`,
    },
    useExample('Plain'),
  )
  assert.deepEqual(result, { checked: 1, errors: [] })
})

test('an example with format errors reports them and is not rendered', async () => {
  const { errors, checked } = await run(
    { 'index.js': 'export function A() { return null }\n' },
    'const x = 1;\n<p>Hi</p>',
  )
  assert.equal(checked, 0)
  assert.match(errors[0], /thing\/state\.jsx: has `const x = 1;`/u)
})

test('with no examples the check passes and renders nothing', async () => {
  const root = join(scratch, `root-${(counter += 1)}`)
  mkdirSync(join(root, 'thing'), { recursive: true })
  writeFileSync(join(root, 'thing', 'state.html'), '<p>Hi</p>')
  const result = await checkReactServer(['thing'], {
    root,
    moduleDir: makeModuleDir(),
  })
  assert.deepEqual(result, { checked: 0, errors: [] })
})

test('with examples and no built package it names the build', async () => {
  const root = join(scratch, `root-${(counter += 1)}`)
  mkdirSync(join(root, 'thing'), { recursive: true })
  writeFileSync(join(root, 'thing', 'state.jsx'), '<p>Hi</p>')
  writeFileSync(join(root, 'thing', 'state.html'), '<p>x</p>')
  const { errors } = await checkReactServer(['thing'], {
    root,
    moduleDir: makeModuleDir(),
  })
  assert.equal(errors.length, 1)
  assert.match(errors[0], /pnpm --filter @pathableai\/react build/u)
})

test('the CLI says so when there is nothing to check', () => {
  const root = join(scratch, 'empty-root')
  mkdirSync(join(root, 'thing'), { recursive: true })
  writeFileSync(join(root, 'thing', 'state.html'), '<p>Hi</p>')
  const result = spawnSync(
    process.execPath,
    [join(packageRoot, 'react-server.mjs'), '--fixtures', root],
    { encoding: 'utf8' },
  )
  assert.equal(result.status, 0)
  assert.match(result.stdout, /no React examples; nothing to check/u)
})

/** The `'use client'` modules of the fake package `accordionFiles` builds. */
const fakeClientModules = [
  'dist/components/Accordion/Accordion.js',
  'dist/components/Accordion/AccordionButton.js',
  'dist/components/Accordion/AccordionPanel.js',
  'dist/components/Button/ButtonToggle.js',
]

/**
 * A fake built package with client modules shaped like the accordion's three
 * and the toggle part of Button.
 */
const accordionFiles = (overrides = {}) => ({
  'index.js': `import { createElement } from 'react'
import { Accordion } from './components/Accordion/Accordion.js'
import { AccordionPanel } from './components/Accordion/AccordionPanel.js'
export { Accordion }
export function AccordionItem({ id, children }) {
  return createElement(AccordionPanel, { id }, children)
}
export async function ServerOnly() {
  await null
  return createElement('p', null, 'from the server')
}
export { Other } from './components/Other/Other.js'
`,
  'components/Accordion/Accordion.js': `'use client'
import { createContext, createElement, useState } from 'react'
export const Context = createContext(null)
export function Accordion({ children }) {
  const [open] = useState(0)
  return createElement('div', { 'data-open': open }, children)
}
`,
  'components/Accordion/AccordionButton.js': `'use client'
import { createContext } from 'react'
export const Button = createContext(null)
`,
  'components/Accordion/AccordionPanel.js': `'use client'
import { createElement, useState } from 'react'
export function AccordionPanel({ id, children }) {
  const [hidden] = useState(false)
  return createElement('div', { id, hidden }, children)
}
`,
  'components/Button/ButtonToggle.js': `'use client'
export const ButtonToggle = null
`,
  'components/Other/Other.js': `import { createElement } from 'react'
export function Other() { return createElement('p', null, 'other') }
`,
  ...overrides,
})

const accordionExample = `import { Accordion, AccordionItem, ServerOnly } from '@pathableai/react'
<Accordion><AccordionItem id="a"><ServerOnly /></AccordionItem></Accordion>`

test('the accordion modules may hold client code, and a server-only child in a panel renders on the server', async () => {
  const outputs = {}
  const { errors } = await run(accordionFiles(), accordionExample, {
    allowedClientModules: fakeClientModules,
    checkClientModuleSet: true,
    outputs,
  })
  assert.deepEqual(errors, [])
  const output = outputs['thing/state.jsx']
  assert.match(output, /from the server/u)
  assert.match(output, /Accordion\.js/u)
})

test("a 'use client' planted in another component's module fails", async () => {
  const { errors } = await run(
    accordionFiles({
      'components/Other/Other.js': `'use client'
import { createElement } from 'react'
export function Other() { return createElement('p', null, 'other') }
`,
    }),
    `import { Other } from '@pathableai/react'
<Other />`,
    { allowedClientModules: fakeClientModules, checkClientModuleSet: true },
  )
  assert.ok(
    errors.includes(
      "thing/state.jsx: Other: 'use client' directive in dist/components/Other/Other.js",
    ),
    errors.join('\n'),
  )
  assert.ok(
    errors.some((error) =>
      /dist\/components\/Other\/Other\.js, which is not allowed/u.test(error),
    ),
    errors.join('\n'),
  )
})

test('a dist whose set of use client modules differs from the allowlist fails', async () => {
  const missing = await run(
    accordionFiles({
      'components/Accordion/AccordionPanel.js': `import { createElement } from 'react'
export function AccordionPanel({ id, children }) {
  return createElement('div', { id }, children)
}
`,
    }),
    accordionExample,
    { allowedClientModules: fakeClientModules, checkClientModuleSet: true },
  )
  assert.ok(
    missing.errors.some((error) =>
      error.endsWith(
        "dist/components/Accordion/AccordionPanel.js has no 'use client' directive, but is allowed",
      ),
    ),
    missing.errors.join('\n'),
  )
  const extra = await run(
    accordionFiles({
      'unreached.js': `'use client'
export const unused = 1
`,
    }),
    accordionExample,
    { allowedClientModules: fakeClientModules, checkClientModuleSet: true },
  )
  assert.ok(
    extra.errors.some((error) =>
      error.endsWith(
        "'use client' directive in dist/unreached.js, which is not allowed",
      ),
    ),
    extra.errors.join('\n'),
  )
})

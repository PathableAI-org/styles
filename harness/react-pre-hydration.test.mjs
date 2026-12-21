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
import { after, test } from 'node:test'

import { packageRoot } from './fixtures-root.mjs'
import {
  checkPreHydrationParity,
  renderFlightToHtml,
} from './react-pre-hydration.mjs'

const scratch = mkdtempSync(join(tmpdir(), 'react-pre-hydration-'))
after(() => rmSync(scratch, { recursive: true, force: true }))

let counter = 0

const CLIENT = 'dist/Client.js'

/** Runs one example against a fake package whose `Client` is a client module. */
async function run(clientSource, fixture, example) {
  const moduleDir = join(scratch, `mod-${(counter += 1)}`)
  mkdirSync(join(moduleDir, 'node_modules', '@pathableai', 'react', 'dist'), {
    recursive: true,
  })
  for (const name of ['react', 'react-dom']) {
    symlinkSync(
      join(packageRoot, 'node_modules', name),
      join(moduleDir, 'node_modules', name),
    )
  }
  const pkg = join(moduleDir, 'node_modules', '@pathableai', 'react')
  writeFileSync(
    join(pkg, 'package.json'),
    JSON.stringify({
      name: '@pathableai/react',
      type: 'module',
      exports: { '.': { import: './dist/index.js' } },
    }),
  )
  writeFileSync(
    join(pkg, 'dist', 'index.js'),
    `export { Client } from './Client.js'
export function Broken() {
  throw new Error('boom')
}
`,
  )
  writeFileSync(join(pkg, CLIENT), clientSource)
  const root = join(scratch, `root-${(counter += 1)}`)
  mkdirSync(join(root, 'thing'), { recursive: true })
  writeFileSync(join(root, 'thing', 'state.jsx'), example)
  writeFileSync(join(root, 'thing', 'state.html'), fixture)
  return checkPreHydrationParity(['thing'], {
    root,
    moduleDir,
    allowedClientModules: [CLIENT],
  })
}

const EXAMPLE = `import { Client } from '@pathableai/react'
<Client>hello</Client>`

const clientRendering = (markup) => `'use client'
import { createElement, useState } from 'react'
export function Client({ children }) {
  const [open] = useState(false)
  return ${markup}
}
`

test('passes when the client module renders its fixture before hydration', async () => {
  // useState proves the module is the real one, run outside the Flight step.
  const { checked, errors } = await run(
    clientRendering(
      `createElement('p', { 'data-open': String(open) }, children)`,
    ),
    '<p data-open="false">hello</p>',
    EXAMPLE,
  )
  assert.equal(checked, 1)
  assert.deepEqual(errors, [])
})

test('fails naming the example and the difference when the markup differs', async () => {
  const { errors } = await run(
    clientRendering(`createElement('div', null, children)`),
    '<p>hello</p>',
    EXAMPLE,
  )
  assert.equal(errors.length, 1)
  assert.match(errors[0], /^thing\/state\.jsx \(pre-hydration\): rendered /u)
  assert.match(errors[0], /<div>/u)
  assert.match(errors[0], /<p>/u)
})

test('a Flight render error fails the mode', async () => {
  const { errors } = await run(
    clientRendering(`createElement('p', null, children)`),
    '<p>hello</p>',
    `import { Client, Broken } from '@pathableai/react'
<Client><Broken /></Client>`,
  )
  assert.equal(errors.length, 1)
  assert.match(errors[0], /^thing\/state\.jsx: .*boom/u)
})

test('passes for a long multibyte text that Flight sends as a text row', async () => {
  const text = 'é€😀a'.repeat(400)
  const { errors } = await run(
    clientRendering(`createElement('p', null, children)`),
    `<p>${text}</p>`,
    `import { Client } from '@pathableai/react'
<Client>{${JSON.stringify(text)}}</Client>`,
  )
  assert.deepEqual(errors, [])
})

test('a malformed Flight payload rejects instead of crashing', async () => {
  const flight = `0:T400,${'a'.repeat(10)}\n`
  await assert.rejects(renderFlightToHtml(flight))
})

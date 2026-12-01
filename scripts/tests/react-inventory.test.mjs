import assert from 'node:assert/strict'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { afterEach, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

import { collectInventory, run } from '../react-inventory.mjs'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const roots = []

const write = (root, file, content) => {
  mkdirSync(dirname(join(root, file)), { recursive: true })
  writeFileSync(join(root, file), content)
}

const page = (slug, name) =>
  `---\nname: ${slug}\nslug: ${slug}\nreact:\n  export: ${name}\n---\n\nBody\n`

const makeRoot = () => {
  const root = mkdtempSync(join(tmpdir(), 'react-inventory-'))
  roots.push(root)
  const src = 'packages/react/src'
  write(
    root,
    `${src}/index.ts`,
    "export { ThemeProvider } from './theme/index.js'\nexport { TextInput } from './components/TextInput/index.js'\nexport type { Foo } from './components/Foo/index.js'\n",
  )
  write(root, `${src}/theme/index.ts`, 'export const ThemeProvider = 1\n')
  write(
    root,
    `${src}/components/TextInput/index.ts`,
    "export { TextInput } from './TextInput.js'\n",
  )
  write(
    root,
    `${src}/components/TextInput/TextInput.tsx`,
    "import '@pathableai/styles/css/input.css'\nimport { FormFieldLabel } from '../../internal/form-field/label.js'\nimport { helper } from '../../internal/form-field/helper.js'\nexport const TextInput = () => FormFieldLabel() + helper\n",
  )
  write(
    root,
    `${src}/internal/form-field/label.tsx`,
    "import '@pathableai/styles/css/label.css'\nexport const FormFieldLabel = () => ''\n",
  )
  write(
    root,
    `${src}/internal/form-field/helper.ts`,
    'export const helper = 1\n',
  )
  write(root, 'components/text-input.md', page('text-input', 'TextInput'))
  write(
    root,
    'packages/react/README.md',
    '# React\n\n<!-- react-inventory:start -->\n<!-- react-inventory:end -->\n',
  )
  return root
}

afterEach(() => {
  while (roots.length) rmSync(roots.pop(), { recursive: true, force: true })
})

describe('react inventory', () => {
  it('lists public components and the internal parts they reach', () => {
    const { rows, errors } = collectInventory(makeRoot())
    assert.deepEqual(errors, [])
    assert.deepEqual(rows, [
      {
        name: 'TextInput',
        visibility: 'public',
        realises:
          'page `components/text-input.md`, fixtures `fixtures/text-input/`',
        css: ['css/input.css'],
      },
      {
        name: 'FormFieldLabel',
        visibility: 'internal',
        realises: 'used by `TextInput`',
        css: ['css/label.css'],
      },
    ])
  })

  it('fails the check until regenerated, then passes', async () => {
    const root = makeRoot()
    assert.equal((await run(root, { check: true })).ok, false)
    assert.equal((await run(root)).ok, true)
    assert.equal((await run(root, { check: true })).ok, true)
  })

  it('fails the check when an exported component is added', async () => {
    const root = makeRoot()
    await run(root)
    write(
      root,
      'packages/react/src/index.ts',
      `${readFileSync(join(root, 'packages/react/src/index.ts'), 'utf8')}export { Select } from './components/Select/index.js'\n`,
    )
    write(
      root,
      'packages/react/src/components/Select/index.ts',
      'export const Select = 1\n',
    )
    write(root, 'components/select.md', page('select', 'Select'))
    const result = await run(root, { check: true })
    assert.equal(result.ok, false)
    assert.match(result.messages[0], /stale/)
  })

  it('fails the check when a CSS import changes', async () => {
    const root = makeRoot()
    await run(root)
    write(
      root,
      'packages/react/src/internal/form-field/label.tsx',
      "import '@pathableai/styles/css/other.css'\nexport const FormFieldLabel = () => ''\n",
    )
    assert.equal((await run(root, { check: true })).ok, false)
  })

  it('errors on a public component with no page', () => {
    const root = makeRoot()
    rmSync(join(root, 'components/text-input.md'))
    const { errors } = collectInventory(root)
    assert.match(errors[0], /TextInput has no component page/)
  })

  it('errors on a page export that is not public', () => {
    const root = makeRoot()
    write(root, 'components/ghost.md', page('ghost', 'Ghost'))
    const { errors } = collectInventory(root)
    assert.match(errors[0], /Ghost, which src\/index.ts does not export/)
  })

  it('accepts a list of exports on one page', () => {
    const root = makeRoot()
    write(
      root,
      'components/text-input.md',
      '---\nslug: text-input\nreact:\n  export:\n    - TextInput\n---\n',
    )
    assert.deepEqual(collectInventory(root).errors, [])
  })

  it('keeps the real README inventory current', async () => {
    const result = await run(repoRoot, { check: true })
    assert.deepEqual(result.messages.slice(0, 1).length, 1)
    assert.equal(result.ok, true, result.messages.join('\n'))
  })
})

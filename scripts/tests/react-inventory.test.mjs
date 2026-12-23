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
    "export { Widget } from './extras/index.js'\nexport { TextInput } from './components/TextInput/index.js'\nexport type { Foo } from './components/Foo/index.js'\n",
  )
  write(root, `${src}/extras/index.ts`, 'export const Widget = 1\n')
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
  write(root, 'components/pages/text-input.md', page('text-input', 'TextInput'))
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
  it('lists public components and the internal parts they reach', async () => {
    const { rows, errors } = await collectInventory(makeRoot())
    assert.deepEqual(errors, [])
    assert.deepEqual(rows, [
      {
        name: 'TextInput',
        visibility: 'public',
        realises:
          'page `components/pages/text-input.md`, fixtures `fixtures/text-input/`',
        css: ['css/input.css'],
      },
      {
        name: 'Widget',
        visibility: 'public',
        realises: 'no component page',
        css: [],
      },
      {
        name: 'FormFieldLabel',
        visibility: 'internal',
        realises: 'used by `TextInput`',
        css: ['css/label.css'],
      },
    ])
  })

  it('lists an unreached internal part of a .tsx module', async () => {
    const root = makeRoot()
    write(
      root,
      'packages/react/src/internal/form-field/fieldset.tsx',
      "import '@pathableai/styles/css/fieldset.css'\nexport const FormFieldFieldset = () => ''\n",
    )
    write(
      root,
      'packages/react/src/internal/legacy/DatePickerCalendar.ts',
      'export const DatePickerCalendar = () => 1\n',
    )
    write(
      root,
      'packages/react/src/internal/form-field/legend.tsx',
      "export const FormFieldLegend = () => ''\n",
    )
    const { rows } = await collectInventory(root)
    assert.deepEqual(
      rows.filter((row) => row.realises.startsWith('not yet')),
      [
        {
          name: 'FormFieldFieldset',
          visibility: 'internal',
          realises: 'not yet used by a public component',
          css: ['css/fieldset.css'],
        },
        {
          name: 'FormFieldLegend',
          visibility: 'internal',
          realises: 'not yet used by a public component',
          css: [],
        },
      ],
    )
    assert.equal(
      rows.some((row) => row.name === 'DatePickerCalendar'),
      false,
    )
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
    write(root, 'components/pages/select.md', page('select', 'Select'))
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

  it('lists a public export defined outside src/components as having no page', async () => {
    const { rows } = await collectInventory(makeRoot())
    assert.deepEqual(
      rows.filter((row) => row.realises === 'no component page'),
      [
        {
          name: 'Widget',
          visibility: 'public',
          realises: 'no component page',
          css: [],
        },
      ],
    )
  })

  it('errors on a public component with no page', async () => {
    const root = makeRoot()
    rmSync(join(root, 'components/pages/text-input.md'))
    const { errors } = await collectInventory(root)
    assert.match(errors[0], /TextInput has no component page/)
  })

  it('does not error on a page export that is not public', async () => {
    const root = makeRoot()
    write(root, 'components/pages/ghost.md', page('ghost', 'Ghost'))
    assert.deepEqual((await collectInventory(root)).errors, [])
  })

  it('lists an additional export of a page as realising that page', async () => {
    const root = makeRoot()
    write(
      root,
      'packages/react/src/index.ts',
      `${readFileSync(join(root, 'packages/react/src/index.ts'), 'utf8')}export { TextInputGroup } from './components/TextInput/index.js'\n`,
    )
    write(
      root,
      'packages/react/src/components/TextInput/index.ts',
      "export { TextInput } from './TextInput.js'\nexport { TextInputGroup } from './TextInputGroup.js'\n",
    )
    write(
      root,
      'packages/react/src/components/TextInput/TextInputGroup.tsx',
      "import '@pathableai/styles/css/input-group.css'\nexport const TextInputGroup = () => 1\n",
    )
    write(
      root,
      'components/pages/text-input.md',
      '---\nname: text-input\nslug: text-input\nreact:\n  export: TextInput\n  additional-exports:\n    - export: TextInputGroup\n      props: []\n---\n\nBody\n',
    )
    const { rows, errors } = await collectInventory(root)
    assert.deepEqual(errors, [])
    assert.deepEqual(
      rows.find((row) => row.name === 'TextInputGroup'),
      {
        name: 'TextInputGroup',
        visibility: 'public',
        realises:
          'page `components/pages/text-input.md`, fixtures `fixtures/text-input/`',
        css: ['css/input-group.css'],
      },
    )
  })

  it('lists every page that declares an export, slugs sorted', async () => {
    const root = makeRoot()
    write(root, 'components/pages/affix.md', page('affix', 'TextInput'))
    const { rows, errors } = await collectInventory(root)
    assert.deepEqual(errors, [])
    assert.equal(
      rows.find((row) => row.name === 'TextInput').realises,
      'page `components/pages/affix.md`, fixtures `fixtures/affix/`; page `components/pages/text-input.md`, fixtures `fixtures/text-input/`',
    )
  })

  it('keeps the real README inventory current', async () => {
    const result = await run(repoRoot, { check: true })
    assert.equal(result.ok, true, result.messages.join('\n'))
    assert.deepEqual(result.messages, [
      'The React component inventory is current.',
    ])
  })
})

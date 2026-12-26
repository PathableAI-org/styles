import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { describe, it } from 'node:test'

import { renderTarget } from '@pathableai/component-docs/write'
import {
  readEntryPoint,
  renderEntryPoint,
  renderTarget as renderFiles,
} from '@pathableai/component-pages'

/** The real React package folder, found by package resolution. */
const reactFolder = join(
  createRequire(import.meta.url).resolve('@pathableai/react/package.json'),
  '..',
)

describe('component docs: the real source', () => {
  const real = readEntryPoint()
  const peerDependencies = JSON.parse(
    readFileSync(join(reactFolder, 'package.json'), 'utf8'),
  ).peerDependencies

  it('renders react under 8 KiB with the real peer ranges', () => {
    const out = renderEntryPoint(real, 'react', { peerDependencies })
    const card = {
      slug: 'card',
      file: 'card.md',
      markdown: '',
      data: {
        name: 'Card',
        react: {
          export: 'CardGroup',
          'additional-exports': [{ export: 'Card' }],
        },
      },
    }
    const index = renderFiles('react', {
      pages: [card],
      covered: new Set(['card']),
      entryPoint: real,
      reactSources: { 'guarantees.md': '', 'styles-page.md': '' },
      peerDependencies,
    }).get('../component-index.md')
    assert.match(
      index,
      /- \[`Card`\]\(components\/card\.md\)\n- \[`CardGroup`\]\(components\/card\.md\)\n/u,
    )
    const statement = Object.entries(peerDependencies)
      .map(([name, range]) => `\`${name}\` \`${range}\``)
      .join(' and ')
    assert.ok(out.includes(statement))
    assert.ok(Buffer.byteLength(out) < 8 * 1024)
    assert.deepEqual(
      out
        .match(/^---\n([\s\S]*?)\n---\n/u)[1]
        .split('\n')
        .map((line) => line.split(':')[0]),
      ['name', 'description'],
    )
    assert.ok(!out.includes('{{'))
  })
})

describe('component docs: the real repository', () => {
  it('renders the text-input React page', async () => {
    const files = await renderTarget('react', { packageDir: reactFolder })
    assert.ok(files.has('text-input.md'))
    assert.ok(!files.has('index.md'))
    const output = files.get('text-input.md')
    assert.ok(output.includes('```jsx\n'))
    assert.ok(output.includes('### React guarantees'))
    assert.ok(output.includes('`@pathableai/styles/components/text-input.md`'))
  })
})

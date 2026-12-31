import { assert, describe, expect, it } from '@effect/vitest'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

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
  const { peerDependencies } = JSON.parse(
    readFileSync(join(reactFolder, 'package.json'), 'utf8'),
  ) as { peerDependencies: Record<string, string> }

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
    assert.isDefined(index)
    assert.match(
      index,
      /- \[`Card`\]\(components\/card\.md\)\n- \[`CardGroup`\]\(components\/card\.md\)\n/u,
    )
    const statement = Object.entries(peerDependencies)
      .map(([name, range]) => `\`${name}\` \`${range}\``)
      .join(' and ')
    assert.ok(out.includes(statement))
    assert.ok(Buffer.byteLength(out) < 8 * 1024)
    const front = /^---\n([\s\S]*?)\n---\n/u.exec(out)?.[1]
    assert.isDefined(front)
    expect(front.split('\n').map((line) => line.split(':')[0])).toStrictEqual([
      'name',
      'description',
    ])
    assert.ok(!out.includes('{{'))
  })
})

describe('component docs: the real repository', () => {
  it('renders the text-input React page', { timeout: 60_000 }, async () => {
    const files = await renderTarget('react', { packageDir: reactFolder })
    assert.ok(files.has('text-input.md'))
    assert.ok(!files.has('index.md'))
    const output = files.get('text-input.md')
    assert.isDefined(output)
    assert.ok(output.includes('```jsx\n'))
    assert.ok(output.includes('### React guarantees'))
    assert.ok(output.includes('`@pathableai/styles/components/text-input.md`'))
  })
})

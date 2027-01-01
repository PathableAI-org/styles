// The cascade layers of the public bundles, compiled from the live styles
// source. Here rather than in `@pathableai/styles-build`, which cannot declare
// the styles package.

import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { dirname } from 'node:path'

import { assert, describe, it } from '@effect/vitest'
import postcss, { type ChildNode, type Node, type Root } from 'postcss'

const styles = dirname(
  createRequire(import.meta.url).resolve('@pathableai/styles/package.json'),
)

// A compile of a whole bundle passes the 5 s default.
const TIMEOUT = 120_000

const compile = (entry: string) =>
  execFileSync(
    'pnpm',
    [
      'exec',
      'sass',
      '--quiet',
      '--quiet-deps',
      '--load-path=node_modules/@uswds/uswds/packages',
      entry,
    ],
    { cwd: styles, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  )

// A utility beats a component class because pathable.utilities is declared
// after pathable.components in the layer order statement, whatever order the
// files load in. Position in the file no longer decides the cascade, so these
// tests assert the layer contract: the order statement comes first and every
// rule sits in the layer that owns it.
const layers = ['pathable.base', 'pathable.components', 'pathable.utilities']
const entries = [
  'src/index.scss',
  'src/components.scss',
  'src/utilities.scss',
  'src/theme-default.scss',
]

const parse = (entry: string) => postcss.parse(compile(entry))

function layerOf(node: ChildNode) {
  let n: Node | undefined = node.parent
  while (n) {
    if (n.type === 'atrule' && 'params' in n && 'name' in n) {
      if (n.name === 'layer') return String(n.params)
    }
    n = (n as { parent?: Node }).parent
  }
  return undefined
}

// Layers of every rule (or at-rule) whose selector/name matches the probe.
function layersOf(
  root: Root,
  matches: (text: string) => boolean,
  type: 'rule' | 'atrule' = 'rule',
) {
  const found: Array<string | undefined> = []
  root.walk((node) => {
    if (node.type !== type) return
    if (matches(node.type === 'rule' ? node.selector : node.name)) {
      found.push(layerOf(node))
    }
  })
  return found
}

// A rule matches when any of its selectors is, or starts with, the probe as
// a whole class name (not a longer name that shares the prefix).
const selectorHas = (name: string) => (selector: string) =>
  selector.split(',').some((part) => {
    const text = part.trim()
    return text.startsWith(name) && !/^[\w-]/.test(text.slice(name.length))
  })

describe('the layers of the public bundles', () => {
  for (const entry of entries) {
    it(
      `${entry} declares the layer order first and only emits layer blocks`,
      () => {
        const nodes = parse(entry).nodes.filter(
          (n) =>
            n.type !== 'comment' &&
            !(n.type === 'atrule' && n.name === 'charset'),
        )
        assert.isAbove(nodes.length, 0, 'the output has content')
        const [order, ...rest] = nodes
        if (order?.type !== 'atrule') assert.fail('no order statement')
        assert.strictEqual(order.name, 'layer')
        assert.isUndefined(order.nodes, 'the order statement has no body')
        assert.strictEqual(order.params.replace(/\s+/g, ' '), layers.join(', '))
        for (const node of rest) {
          if (node.type !== 'atrule') {
            assert.fail(`unexpected top-level ${node.type}`)
          }
          assert.strictEqual(node.name, 'layer')
          assert.include(layers, node.params, `unknown layer ${node.params}`)
        }
      },
      TIMEOUT,
    )
  }

  it(
    'styles.css puts each rule in the layer that owns it',
    () => {
      const css = parse('src/index.scss')
      const probes = [
        ['.pathable-button', 'pathable.components'],
        ['.pathable-checkbox', 'pathable.components'],
        ['.pathable-table', 'pathable.components'],
        ['.bg-primary', 'pathable.utilities'],
        ['.display-none', 'pathable.utilities'],
        ['.tablet\\:display-flex', 'pathable.utilities'],
        ['.padding-0', 'pathable.utilities'],
        ['.grid-row', 'pathable.utilities'],
        [':where(:root)', 'pathable.base'],
      ] as const
      for (const [selector, layer] of probes) {
        const found = layersOf(css, selectorHas(selector))
        assert.isAbove(found.length, 0, `${selector} is present`)
        for (const actual of found) {
          assert.strictEqual(actual, layer, `${selector} is in ${layer}`)
        }
      }
      const fontFaces = layersOf(css, (name) => name === 'font-face', 'atrule')
      assert.isAbove(fontFaces.length, 0, '@font-face is present')
      for (const actual of fontFaces) {
        assert.strictEqual(actual, 'pathable.base')
      }
    },
    TIMEOUT,
  )
})

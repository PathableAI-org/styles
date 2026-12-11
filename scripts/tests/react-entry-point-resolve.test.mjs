import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'

import { readEntryPoint } from '@pathableai/component-pages'

import { renderEntryPoint } from '../component-docs/entry-point.mjs'

const root = join(import.meta.dirname, '../..')
const source = readEntryPoint()
const peerDependencies = JSON.parse(
  readFileSync(join(root, 'packages/react/package.json'), 'utf8'),
).peerDependencies

const entryPoint = renderEntryPoint(source, 'react', {
  peerDependencies,
  componentPages: [],
})
const command = entryPoint.match(/```sh\n([\s\S]*?)\n```/u)?.[1]

const writeJson = (file, value) => {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, JSON.stringify(value))
}

/** A fake @pathableai/react package folder. */
const fakeReact = (dir) =>
  writeJson(join(dir, 'package.json'), {
    name: '@pathableai/react',
    version: '0.0.0',
    exports: { './package.json': './package.json' },
  })

/** A fake @pathableai/styles package folder with its entry point. */
const fakeStyles = (dir) => {
  writeJson(join(dir, 'package.json'), {
    name: '@pathableai/styles',
    version: '0.0.0',
    exports: {
      './components/*': './components/*',
      './package.json': './package.json',
    },
  })
  mkdirSync(join(dir, 'components'), { recursive: true })
  writeFileSync(join(dir, 'components/SKILL.md'), '# fake\n')
}

const layouts = {
  'the npm nested layout': (app) => {
    const modules = join(app, 'node_modules/@pathableai')
    fakeReact(join(modules, 'react'))
    const styles = join(modules, 'react/node_modules/@pathableai/styles')
    fakeStyles(styles)
    return styles
  },
  'the pnpm layout': (app) => {
    const modules = join(app, 'node_modules/@pathableai')
    const store = join(app, 'node_modules/.pnpm/x/node_modules/@pathableai')
    fakeReact(join(store, 'react'))
    const styles = join(store, 'styles')
    fakeStyles(styles)
    mkdirSync(modules, { recursive: true })
    symlinkSync(join(store, 'react'), join(modules, 'react'), 'dir')
    return styles
  },
}

describe('the React entry point resolve instruction', () => {
  it('has a command', () => {
    assert.ok(command?.startsWith('node -p '))
  })

  for (const [name, build] of Object.entries(layouts)) {
    it(`finds the styles copy react resolves in ${name}`, () => {
      const app = mkdtempSync(join(tmpdir(), 'react-resolve-'))
      try {
        const expected = build(app)
        // A different top-level copy that a wrong resolution would find.
        fakeStyles(join(app, 'node_modules/@pathableai/styles'))
        const printed = execFileSync('sh', ['-c', command], {
          cwd: app,
          encoding: 'utf8',
        }).trim()
        assert.equal(
          realpathSync(printed),
          realpathSync(join(expected, 'components/SKILL.md')),
        )
      } finally {
        rmSync(app, { recursive: true, force: true })
      }
    })
  }
})

import { assert, describe, it } from '@effect/vitest'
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
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

import { readEntryPoint, renderEntryPoint } from '@pathableai/component-pages'

const source = readEntryPoint()
const { peerDependencies } = JSON.parse(
  readFileSync(
    createRequire(import.meta.url).resolve('@pathableai/react/package.json'),
    'utf8',
  ),
) as { peerDependencies: Record<string, string> }

const entryPoint = renderEntryPoint(source, 'react', { peerDependencies })
const command = entryPoint.match(/```sh\n([\s\S]*?)\n```/u)?.[1]

const writeJson = (file: string, value: unknown) => {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, JSON.stringify(value))
}

/** A fake @pathableai/react package folder. */
const fakeReact = (dir: string) =>
  writeJson(join(dir, 'package.json'), {
    name: '@pathableai/react',
    version: '0.0.0',
    exports: { './package.json': './package.json' },
  })

/** A fake @pathableai/styles package folder with its entry point. */
const fakeStyles = (dir: string) => {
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
  'the npm nested layout': (app: string) => {
    const modules = join(app, 'node_modules/@pathableai')
    fakeReact(join(modules, 'react'))
    const styles = join(modules, 'react/node_modules/@pathableai/styles')
    fakeStyles(styles)
    return styles
  },
  'the pnpm layout': (app: string) => {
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
        assert.isDefined(command)
        const expected = build(app)
        // A different top-level copy that a wrong resolution would find.
        fakeStyles(join(app, 'node_modules/@pathableai/styles'))
        const printed = execFileSync('sh', ['-c', command], {
          cwd: app,
          encoding: 'utf8',
        }).trim()
        assert.strictEqual(
          realpathSync(printed),
          realpathSync(join(expected, 'components/SKILL.md')),
        )
      } finally {
        rmSync(app, { recursive: true, force: true })
      }
    })
  }
})

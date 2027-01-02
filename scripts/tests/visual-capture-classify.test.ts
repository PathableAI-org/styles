import { assert, describe, it } from '@effect/vitest'
import { stringify } from 'yaml'

import {
  classifyChanges,
  classifyLockfile,
  classifyManifest,
  classifyPath,
} from '../visual-capture/classify.ts'
import {
  COMPARED_DIRS,
  classifyOutputChanges,
  compareTrees,
  isHashed,
} from '../visual-capture/precheck.ts'

describe('classifyPath', () => {
  it('renders the styles source, fonts, images and build scripts', () => {
    for (const path of [
      'packages/styles/src/pathable-component-wrappers/_button.scss',
      'packages/styles/src/index.scss',
      'packages/styles/fonts/a.woff2',
      'packages/styles/img/sprite.svg',
      'packages/styles/scripts/build-css-modules.mjs',
      'packages/styles/scripts/copy-icons.mjs',
    ]) {
      assert.strictEqual(classifyPath(path).kind, 'render', path)
    }
  })

  it('renders fixture HTML in a component folder only', () => {
    assert.strictEqual(
      classifyPath('fixtures/button/default.html').kind,
      'render',
    )
    for (const path of [
      'fixtures/checks/page.html',
      'fixtures/scripts/x.html',
      'fixtures/node_modules/x/y.html',
      'fixtures/.cache/x.html',
      'fixtures/button/notes.txt',
      'fixtures/package.json',
      'fixtures/checks/html.mjs',
      'fixtures/checks/reader.mjs',
      'harness/axe.mjs',
    ]) {
      assert.strictEqual(classifyPath(path).kind, 'none', path)
    }
  })

  it('renders the sources of the styles build workspace', () => {
    for (const name of [
      'assets',
      'build',
      'cli',
      'css-modules',
      'css-reader',
      'internal-icons',
      'sass',
      'styles-package',
      'usa-selectors',
    ]) {
      const path = `packages/styles-build/src/${name}.ts`
      assert.strictEqual(classifyPath(path).kind, 'render', path)
    }
  })

  it('leaves the checks and tests of the styles build workspace alone', () => {
    for (const name of [
      'build.test',
      'memory-files',
      'lint-tokens',
      'tokens',
      'check-deviations',
      'deviations',
      'packed-css',
      'css',
    ]) {
      const path = `packages/styles-build/src/${name}.ts`
      assert.strictEqual(classifyPath(path).kind, 'none', path)
    }
  })

  it('leaves tests of the styles scripts alone', () => {
    const result = classifyPath(
      'packages/styles/scripts/build-css-modules.test.mjs',
    )
    assert.strictEqual(result.kind, 'none')
    assert.strictEqual(
      result.reason,
      'A test of a styles script, not part of the build.',
    )
  })

  it('leaves everything else out of the capture', () => {
    for (const path of [
      'components/pages/button.md',
      'scripts/component-docs/render.mjs',
      'apps/storybook/.storybook/preview.js',
      'packages/react/src/components/Button/Button.tsx',
      'packages/storybook-contracts/src/index.ts',
      'packages/styles/components/button.md',
      'packages/styles/test/a.mjs',
      'packages/styles/README.md',
      'packages/styles-build/src/lint-tokens.ts',
      'README.md',
      'docs/engineering/visual-review.md',
      'package.json',
      'scripts/visual-capture.mjs',
    ]) {
      assert.strictEqual(classifyPath(path).kind, 'none', path)
    }
    assert.strictEqual(
      classifyPath('components/pages/button.md').reason,
      'A component page; it never triggers a capture.',
    )
    assert.strictEqual(
      classifyPath('package.json').reason,
      'Cannot change compiled styles or fixture markup.',
    )
  })

  it('inspects the styles manifest and the lockfile', () => {
    assert.strictEqual(
      classifyPath('packages/styles/package.json').kind,
      'inspect',
    )
    assert.strictEqual(classifyPath('pnpm-lock.yaml').kind, 'inspect')
    assert.strictEqual(classifyPath('package.json').kind, 'none')
  })
})

describe('classifyManifest', () => {
  interface Manifest {
    version?: string
    dependencies: Record<string, string>
    peerDependencies?: Record<string, string>
    devDependencies: Record<string, string>
    scripts: Record<string, string>
  }
  const manifest = (change: (value: Manifest) => void = () => {}) => {
    const value: Manifest = {
      dependencies: { '@uswds/uswds': '3.14.0' },
      devDependencies: { sass: '^1.0.0', yaml: '^2.0.0', eslint: '^9.0.0' },
      scripts: { build: 'sass a b', lint: 'x' },
    }
    change(value)
    return JSON.stringify(value)
  }
  const result = (change: (value: Manifest) => void) =>
    classifyManifest(manifest(), manifest(change))

  it('is render when dependencies or peerDependencies change', () => {
    const deps = result((value) => {
      value.dependencies['@uswds/uswds'] = '3.15.0'
    })
    assert.strictEqual(deps.kind, 'render')
    assert.deepStrictEqual(deps.fields, ['dependencies'])
    assert.strictEqual(
      result((value) => {
        value.peerDependencies = { x: '1' }
      }).kind,
      'render',
    )
  })

  it('is render when a render dev dependency changes', () => {
    for (const name of [
      'sass',
      '@uswds/uswds',
      '@fontsource/nunito',
      'postcss',
      'postcss-selector-parser',
    ]) {
      const next = result((value) => {
        value.devDependencies[name] = '^9.9.9'
      })
      assert.strictEqual(next.kind, 'render', name)
      assert.deepStrictEqual(next.fields, [`devDependencies:${name}`])
    }
  })

  it('is render when a build script changes', () => {
    for (const name of ['build', 'prebuild', 'postbuild']) {
      const next = result((value) => {
        value.scripts[name] = 'changed'
      })
      assert.strictEqual(next.kind, 'render', name)
      assert.deepStrictEqual(next.fields, [`scripts:${name}`])
    }
  })

  it('is none for other fields and other dev dependencies', () => {
    assert.strictEqual(
      result((value) => {
        value.devDependencies.eslint = '^10.0.0'
        value.devDependencies.yaml = '^3.0.0'
        value.scripts.lint = 'y'
        value.version = '2.0.0'
      }).kind,
      'none',
    )
  })

  it('is render with no fields when added, deleted or unparseable', () => {
    for (const next of [
      classifyManifest(null, manifest()),
      classifyManifest(manifest(), null),
      classifyManifest('{', manifest()),
    ]) {
      assert.strictEqual(next.kind, 'render')
      assert.deepStrictEqual(next.fields, [])
    }
  })

  it('reads a manifest of an unexpected shape as one without those fields', () => {
    const full = JSON.stringify({
      dependencies: { a: '1' },
      scripts: { build: 'b' },
      devDependencies: { sass: '1' },
    })
    for (const text of [
      '[]',
      '"x"',
      '{"devDependencies":[]}',
      '{"scripts":"x"}',
    ]) {
      assert.deepStrictEqual(
        classifyManifest(text, text),
        { kind: 'none', reason: 'No dependency or build script change.' },
        text,
      )
      assert.deepStrictEqual(
        classifyManifest(full, text),
        {
          kind: 'render',
          reason: '"dependencies" changed.',
          fields: ['dependencies', 'devDependencies:sass', 'scripts:build'],
        },
        text,
      )
    }
  })

  it('treats a manifest that is JSON null as one that does not parse', () => {
    for (const [base, head] of [
      ['null', '{}'],
      ['{}', 'null'],
      ['null', 'null'],
    ] as const) {
      assert.deepStrictEqual(classifyManifest(base, head), {
        kind: 'render',
        reason: 'The manifest does not parse.',
        fields: [],
      })
    }
  })
})

interface Dependency {
  specifier: string
  version: string
}

interface Importer {
  dependencies?: Record<string, Dependency>
  devDependencies?: Record<string, Dependency>
}

interface Lock {
  importers: {
    'packages/styles': Required<Importer>
    'packages/react': Required<Pick<Importer, 'dependencies'>>
    [path: string]: Importer
  }
  snapshots: Record<string, { dependencies?: Record<string, string> }>
}

/** A small two-document pnpm lockfile. */
const lockfile = ({ importers, snapshots }: Lock) =>
  `${stringify({ importers: { '.': {} } })}---\n${stringify({ lockfileVersion: '9.0', importers, snapshots })}`

const dep = (version: string) => ({ specifier: version, version })

const baseLock = (): Lock => ({
  importers: {
    'packages/styles': {
      dependencies: { '@uswds/uswds': dep('3.0.0') },
      devDependencies: {
        sass: dep('1.0.0'),
        eslint: dep('1.0.0'),
        '@pathableai/component-docs': {
          specifier: 'workspace:*',
          version: 'link:../../scripts/component-docs',
        },
      },
    },
    'scripts/component-docs': { dependencies: { other: dep('1.0.0') } },
    'packages/react': { dependencies: { react: dep('19.0.0') } },
  },
  snapshots: {
    '@uswds/uswds@3.0.0': { dependencies: { inner: '1.0.0' } },
    'inner@1.0.0': {},
    'sass@1.0.0': {},
    'eslint@1.0.0': {},
    'other@1.0.0': {},
    'react@19.0.0': {},
  },
})

describe('classifyLockfile', () => {
  const base = lockfile(baseLock())
  const changed = (change: (lock: Lock) => void) => {
    const next = baseLock()
    change(next)
    return classifyLockfile(base, lockfile(next))
  }

  it('is none for an identical lockfile', () => {
    assert.strictEqual(classifyLockfile(base, base).kind, 'none')
  })

  it('is none when only a non-render closure changes', () => {
    assert.strictEqual(
      changed((lock) => {
        lock.importers['packages/styles'].devDependencies.eslint = dep('2.0.0')
        lock.snapshots['eslint@2.0.0'] = {}
        lock.importers['packages/react'].dependencies.react = dep('19.1.0')
        lock.snapshots['react@19.1.0'] = {}
      }).kind,
      'none',
    )
  })

  it('is render when a dependency or render dev dependency is bumped', () => {
    assert.strictEqual(
      changed((lock) => {
        lock.importers['packages/styles'].dependencies['@uswds/uswds'] =
          dep('3.1.0')
        lock.snapshots['@uswds/uswds@3.1.0'] = {}
      }).kind,
      'render',
    )
    assert.strictEqual(
      changed((lock) => {
        lock.importers['packages/styles'].devDependencies.sass = dep('1.1.0')
        lock.snapshots['sass@1.1.0'] = {}
      }).kind,
      'render',
    )
  })

  it('counts only the render dependencies of the linked styles build', () => {
    const linked = (sass: string, effect: string) => {
      const lock = baseLock()
      lock.importers['packages/styles'].devDependencies[
        '@pathableai/styles-build'
      ] = { specifier: 'workspace:*', version: 'link:../styles-build' }
      lock.importers['packages/styles-build'] = {
        dependencies: { sass: dep(sass), effect: dep(effect) },
        devDependencies: {},
      }
      return lockfile(lock)
    }
    const before = linked('1.0.0', '4.0.0')
    assert.strictEqual(
      classifyLockfile(before, linked('1.0.0', '4.1.0')).kind,
      'none',
    )
    assert.strictEqual(
      classifyLockfile(before, linked('1.1.0', '4.0.0')).kind,
      'render',
    )
  })

  it('is render when a transitive edge changes', () => {
    assert.strictEqual(
      changed((lock) => {
        lock.snapshots['inner@1.0.0'] = { dependencies: { extra: '1.0.0' } }
        lock.snapshots['extra@1.0.0'] = {}
      }).kind,
      'render',
    )
  })

  it('follows a link to another importer', () => {
    const linked = (lock: Lock, version: string) => {
      lock.importers['packages/styles'].dependencies.lib = {
        specifier: 'workspace:*',
        version: 'link:../lib',
      }
      lock.importers['packages/lib'] = {
        dependencies: { leaf: dep(version) },
      }
      lock.snapshots[`leaf@${version}`] = {}
    }
    const withLink = lockfile(
      (() => {
        const lock = baseLock()
        linked(lock, '1.0.0')
        return lock
      })(),
    )
    const next = baseLock()
    linked(next, '1.1.0')
    assert.strictEqual(
      classifyLockfile(withLink, lockfile(next)).kind,
      'render',
    )
    assert.strictEqual(classifyLockfile(withLink, withLink).kind, 'none')
  })

  it('is render when a lockfile is missing or does not parse', () => {
    assert.strictEqual(classifyLockfile(null, base).kind, 'render')
    assert.strictEqual(classifyLockfile(base, null).kind, 'render')
    assert.strictEqual(classifyLockfile('a: [', base).kind, 'render')
    assert.strictEqual(classifyLockfile(base, 'one document').kind, 'render')
  })

  it('carries no workspace or parts', () => {
    const result = changed((lock) => {
      lock.importers['packages/styles'].devDependencies.sass = dep('1.1.0')
      lock.snapshots['sass@1.1.0'] = {}
    })
    assert.notProperty(result, 'workspaces')
    assert.notProperty(result, 'parts')
  })

  /** A lockfile with one importer entry and one snapshot, of any shape. */
  const shaped = (importer: unknown, snapshot: unknown) =>
    `${stringify({ importers: { '.': {} } })}---\n${stringify({ importers: { 'packages/styles': importer }, snapshots: { 'a@1.0.0': snapshot } })}`
  const plainImporter = { dependencies: { a: '1.0.0' } }
  const plain = shaped(plainImporter, {})
  const unchanged = {
    kind: 'none',
    reason: 'No render dependency closure changed.',
  }
  const resolvedChanged = {
    kind: 'render',
    reason: 'The resolved dependencies of the styles package changed.',
  }

  it('reads a list or a number where a snapshot has a map', () => {
    for (const [snapshot, againstPlain] of [
      [{ dependencies: [] }, unchanged],
      [{ optionalDependencies: 7 }, unchanged],
      [{ dependencies: ['x'] }, resolvedChanged],
    ] as const) {
      const text = shaped(plainImporter, snapshot)
      assert.deepStrictEqual(classifyLockfile(text, text), unchanged, text)
      assert.deepStrictEqual(classifyLockfile(plain, text), againstPlain, text)
    }
  })

  it('reads a list or a number where an importer has a map', () => {
    for (const [importer, againstPlain] of [
      [{ ...plainImporter, optionalDependencies: [] }, unchanged],
      [{ ...plainImporter, optionalDependencies: 7 }, unchanged],
      [{ ...plainImporter, optionalDependencies: ['x'] }, resolvedChanged],
      [{ dependencies: [] }, resolvedChanged],
      [{ optionalDependencies: 7 }, resolvedChanged],
      [{ dependencies: ['x'] }, resolvedChanged],
    ] as const) {
      const text = shaped(importer, {})
      assert.deepStrictEqual(classifyLockfile(text, text), unchanged, text)
      assert.deepStrictEqual(classifyLockfile(plain, text), againstPlain, text)
    }
  })

  it('cannot compare a version that does not convert to text', () => {
    const unconvertible = { b: { toString: 1 } }
    for (const text of [
      shaped(plainImporter, { dependencies: unconvertible }),
      shaped({ ...plainImporter, optionalDependencies: unconvertible }, {}),
      shaped({ dependencies: unconvertible }, {}),
    ]) {
      assert.deepStrictEqual(classifyLockfile(text, text), {
        kind: 'render',
        reason: 'The lockfile could not be compared.',
      })
    }
  })
})

describe('classifyChanges', () => {
  const read =
    (files: Partial<Record<'base' | 'head', Record<string, string>>>) =>
    (side: 'base' | 'head', path: string) =>
      files[side]?.[path] ?? null

  it('requires a capture for one render path and lists each path', () => {
    const result = classifyChanges({
      changes: [
        { status: 'M', path: 'packages/styles/src/index.scss' },
        { status: 'M', path: 'components/pages/button.md' },
      ],
      readFile: read({}),
    })
    assert.strictEqual(result.required, true)
    assert.deepStrictEqual(
      result.paths.map(({ path, render }) => [path, render]),
      [
        ['packages/styles/src/index.scss', true],
        ['components/pages/button.md', false],
      ],
    )
    assert.notProperty(result.paths[0], 'workspaces')
    assert.strictEqual(result.paths[0]?.status, 'M')
  })

  it('does not require a capture when no path can render', () => {
    const result = classifyChanges({
      changes: [
        { status: 'M', path: 'docs/a.md' },
        { status: 'M', path: 'packages/react/src/a.tsx' },
        { status: 'A', path: 'harness/axe.mjs' },
      ],
      readFile: read({}),
    })
    assert.strictEqual(result.required, false)
    assert.isTrue(
      result.paths.every(
        (entry) => typeof entry.reason === 'string' && entry.reason !== '',
      ),
    )
  })

  it('reads the manifest and lockfile content through readFile', () => {
    const manifest = (build: string) => JSON.stringify({ scripts: { build } })
    const result = classifyChanges({
      changes: [
        { status: 'M', path: 'packages/styles/package.json' },
        { status: 'M', path: 'pnpm-lock.yaml' },
      ],
      readFile: read({
        base: {
          'packages/styles/package.json': manifest('a'),
          'pnpm-lock.yaml': lockfile(baseLock()),
        },
        head: {
          'packages/styles/package.json': manifest('b'),
          'pnpm-lock.yaml': lockfile(baseLock()),
        },
      }),
    })
    assert.deepStrictEqual(
      result.paths.map((entry) => entry.render),
      [true, false],
    )
    assert.deepStrictEqual(result.paths[0]?.fields, ['scripts:build'])
  })
})

describe('compared outputs', () => {
  it('compares the styles outputs only', () => {
    assert.deepStrictEqual(COMPARED_DIRS, [
      'packages/styles/dist',
      'packages/styles/fonts',
      'packages/styles/img',
    ])
  })

  it('does not hash source maps', () => {
    assert.strictEqual(isHashed('packages/styles/dist/styles.css.map'), false)
    assert.strictEqual(
      isHashed('packages/styles/dist/css/button.css.map'),
      false,
    )
    assert.strictEqual(isHashed('packages/styles/dist/styles.css'), true)
  })

  it('compareTrees returns capped samples and the full lists', () => {
    const base = new Map<string, string>()
    const head = new Map<string, string>()
    for (let i = 0; i < 12; i++) {
      base.set(`a${String(i).padStart(2, '0')}`, 'x')
      head.set(`a${String(i).padStart(2, '0')}`, 'y')
    }
    base.set('gone', 'x')
    head.set('new', 'x')
    const result = compareTrees(base, head)
    assert.strictEqual(result.same, false)
    assert.strictEqual(result.changed.length, 10)
    assert.strictEqual(result.all.changed.length, 12)
    assert.deepStrictEqual(result.all.added, ['new'])
    assert.deepStrictEqual(result.all.removed, ['gone'])
    assert.deepStrictEqual(result.total, { added: 1, removed: 1, changed: 12 })
    assert.strictEqual(compareTrees(base, base).same, true)
  })
})

describe('classifyOutputChanges', () => {
  const dist = 'packages/styles/dist/'

  it('lists module files and the manifest', () => {
    const result = classifyOutputChanges([
      `${dist}css/button.css`,
      `${dist}css/card.css`,
      `${dist}css/manifest.json`,
      `${dist}styles.css`,
      `${dist}components.css`,
    ])
    assert.deepStrictEqual(result, {
      moduleFiles: [`${dist}css/button.css`, `${dist}css/card.css`],
      manifestChanged: true,
      everyFixture: null,
    })
  })

  it('treats a bundle change alone as every fixture', () => {
    assert.deepStrictEqual(classifyOutputChanges([`${dist}styles.css`]), {
      moduleFiles: [],
      manifestChanged: false,
      everyFixture: 'The bundle changed with no module change.',
    })
  })

  it('treats a path naming no component class as every fixture', () => {
    for (const path of [
      `${dist}css/base.css`,
      `${dist}theme-default.css`,
      'packages/styles/fonts/a.woff2',
      'packages/styles/img/a.svg',
      `${dist}other.txt`,
    ]) {
      const result = classifyOutputChanges([`${dist}css/button.css`, path])
      assert.strictEqual(
        result.everyFixture,
        `Compiled output that names no component class changed (${path}).`,
        path,
      )
      assert.deepStrictEqual(result.moduleFiles, [`${dist}css/button.css`])
    }
  })

  it('treats the utilities module as a module file', () => {
    assert.deepStrictEqual(
      classifyOutputChanges([
        `${dist}css/utilities.css`,
        `${dist}utilities.css`,
      ]),
      {
        moduleFiles: [`${dist}css/utilities.css`],
        manifestChanged: false,
        everyFixture: null,
      },
    )
  })

  it('treats the utilities bundle alone as every fixture', () => {
    assert.strictEqual(
      classifyOutputChanges([`${dist}utilities.css`]).everyFixture,
      'The bundle changed with no module change.',
    )
  })

  it('names the first such path', () => {
    const result = classifyOutputChanges([
      `${dist}theme-default.css`,
      `${dist}css/base.css`,
    ])
    assert.match(result.everyFixture ?? '', /theme-default\.css/)
  })

  it('reports nothing for no paths', () => {
    assert.deepStrictEqual(classifyOutputChanges([]), {
      moduleFiles: [],
      manifestChanged: false,
      everyFixture: null,
    })
  })
})

import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { stringify } from 'yaml'

import {
  classifyChanges,
  classifyLockfile,
  classifyManifest,
  classifyPath,
} from '../visual-capture/classify.mjs'
import {
  COMPARED_DIRS,
  classifyOutputChanges,
  compareTrees,
  isHashed,
} from '../visual-capture/precheck.mjs'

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
      assert.equal(classifyPath(path).kind, 'render', path)
    }
  })

  it('renders fixture HTML in a component folder only', () => {
    assert.equal(classifyPath('fixtures/button/default.html').kind, 'render')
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
      assert.equal(classifyPath(path).kind, 'none', path)
    }
  })

  it('leaves tests and lint scripts of the styles scripts alone', () => {
    for (const path of [
      'packages/styles/scripts/build-css-modules.test.mjs',
      'packages/styles/scripts/lint-tokens.mjs',
    ]) {
      const result = classifyPath(path)
      assert.equal(result.kind, 'none', path)
      assert.equal(
        result.reason,
        'A test or lint script, not part of the build.',
      )
    }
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
      'README.md',
      'docs/engineering/visual-review.md',
      'package.json',
      'scripts/visual-capture.mjs',
    ]) {
      assert.equal(classifyPath(path).kind, 'none', path)
    }
    assert.equal(
      classifyPath('components/pages/button.md').reason,
      'A component page; it never triggers a capture.',
    )
    assert.equal(
      classifyPath('package.json').reason,
      'Cannot change compiled styles or fixture markup.',
    )
  })

  it('inspects the styles manifest and the lockfile', () => {
    assert.equal(classifyPath('packages/styles/package.json').kind, 'inspect')
    assert.equal(classifyPath('pnpm-lock.yaml').kind, 'inspect')
    assert.equal(classifyPath('package.json').kind, 'none')
  })
})

describe('classifyManifest', () => {
  const manifest = (change = () => {}) => {
    const value = {
      dependencies: { '@uswds/uswds': '3.14.0' },
      devDependencies: { sass: '^1.0.0', yaml: '^2.0.0', eslint: '^9.0.0' },
      scripts: { build: 'sass a b', lint: 'x' },
    }
    change(value)
    return JSON.stringify(value)
  }
  const result = (change) => classifyManifest(manifest(), manifest(change))

  it('is render when dependencies or peerDependencies change', () => {
    const deps = result((value) => {
      value.dependencies['@uswds/uswds'] = '3.15.0'
    })
    assert.equal(deps.kind, 'render')
    assert.deepEqual(deps.fields, ['dependencies'])
    assert.equal(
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
      assert.equal(next.kind, 'render', name)
      assert.deepEqual(next.fields, [`devDependencies:${name}`])
    }
  })

  it('is render when a build script changes', () => {
    for (const name of ['build', 'prebuild', 'postbuild']) {
      const next = result((value) => {
        value.scripts[name] = 'changed'
      })
      assert.equal(next.kind, 'render', name)
      assert.deepEqual(next.fields, [`scripts:${name}`])
    }
  })

  it('is none for other fields and other dev dependencies', () => {
    assert.equal(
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
      assert.equal(next.kind, 'render')
      assert.deepEqual(next.fields, [])
    }
  })
})

/** A small two-document pnpm lockfile. */
const lockfile = ({ importers, snapshots }) =>
  `${stringify({ importers: { '.': {} } })}---\n${stringify({ lockfileVersion: '9.0', importers, snapshots })}`

const dep = (version) => ({ specifier: version, version })

const baseLock = () => ({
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
  const changed = (change) => {
    const next = baseLock()
    change(next)
    return classifyLockfile(base, lockfile(next))
  }

  it('is none for an identical lockfile', () => {
    assert.equal(classifyLockfile(base, base).kind, 'none')
  })

  it('is none when only a non-render closure changes', () => {
    assert.equal(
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
    assert.equal(
      changed((lock) => {
        lock.importers['packages/styles'].dependencies['@uswds/uswds'] =
          dep('3.1.0')
        lock.snapshots['@uswds/uswds@3.1.0'] = {}
      }).kind,
      'render',
    )
    assert.equal(
      changed((lock) => {
        lock.importers['packages/styles'].devDependencies.sass = dep('1.1.0')
        lock.snapshots['sass@1.1.0'] = {}
      }).kind,
      'render',
    )
  })

  it('is render when a transitive edge changes', () => {
    assert.equal(
      changed((lock) => {
        lock.snapshots['inner@1.0.0'] = { dependencies: { extra: '1.0.0' } }
        lock.snapshots['extra@1.0.0'] = {}
      }).kind,
      'render',
    )
  })

  it('follows a link to another importer', () => {
    const linked = (lock, version) => {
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
    assert.equal(classifyLockfile(withLink, lockfile(next)).kind, 'render')
    assert.equal(classifyLockfile(withLink, withLink).kind, 'none')
  })

  it('is render when a lockfile is missing or does not parse', () => {
    assert.equal(classifyLockfile(null, base).kind, 'render')
    assert.equal(classifyLockfile(base, null).kind, 'render')
    assert.equal(classifyLockfile('a: [', base).kind, 'render')
    assert.equal(classifyLockfile(base, 'one document').kind, 'render')
  })

  it('carries no workspace or parts', () => {
    const result = changed((lock) => {
      lock.importers['packages/styles'].devDependencies.sass = dep('1.1.0')
      lock.snapshots['sass@1.1.0'] = {}
    })
    assert.equal(result.workspaces, undefined)
    assert.equal(result.parts, undefined)
  })
})

describe('classifyChanges', () => {
  const read = (files) => (side, path) => files[side]?.[path] ?? null

  it('requires a capture for one render path and lists each path', () => {
    const result = classifyChanges({
      changes: [
        { status: 'M', path: 'packages/styles/src/index.scss' },
        { status: 'M', path: 'components/pages/button.md' },
      ],
      readFile: read({}),
    })
    assert.equal(result.required, true)
    assert.deepEqual(
      result.paths.map(({ path, render }) => [path, render]),
      [
        ['packages/styles/src/index.scss', true],
        ['components/pages/button.md', false],
      ],
    )
    assert.equal(result.paths[0].workspaces, undefined)
    assert.equal(result.paths[0].status, 'M')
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
    assert.equal(result.required, false)
    assert.ok(result.paths.every((entry) => entry.reason))
  })

  it('reads the manifest and lockfile content through readFile', () => {
    const manifest = (build) => JSON.stringify({ scripts: { build } })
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
    assert.deepEqual(
      result.paths.map((entry) => entry.render),
      [true, false],
    )
    assert.deepEqual(result.paths[0].fields, ['scripts:build'])
  })
})

describe('compared outputs', () => {
  it('compares the styles outputs only', () => {
    assert.deepEqual(COMPARED_DIRS, [
      'packages/styles/dist',
      'packages/styles/fonts',
      'packages/styles/img',
    ])
  })

  it('does not hash source maps', () => {
    assert.equal(isHashed('packages/styles/dist/styles.css.map'), false)
    assert.equal(isHashed('packages/styles/dist/css/button.css.map'), false)
    assert.equal(isHashed('packages/styles/dist/styles.css'), true)
  })

  it('compareTrees returns capped samples and the full lists', () => {
    const base = new Map()
    const head = new Map()
    for (let i = 0; i < 12; i++) {
      base.set(`a${String(i).padStart(2, '0')}`, 'x')
      head.set(`a${String(i).padStart(2, '0')}`, 'y')
    }
    base.set('gone', 'x')
    head.set('new', 'x')
    const result = compareTrees(base, head)
    assert.equal(result.same, false)
    assert.equal(result.changed.length, 10)
    assert.equal(result.all.changed.length, 12)
    assert.deepEqual(result.all.added, ['new'])
    assert.deepEqual(result.all.removed, ['gone'])
    assert.deepEqual(result.total, { added: 1, removed: 1, changed: 12 })
    assert.equal(compareTrees(base, base).same, true)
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
    assert.deepEqual(result, {
      moduleFiles: [`${dist}css/button.css`, `${dist}css/card.css`],
      manifestChanged: true,
      everyFixture: null,
    })
  })

  it('treats a bundle change alone as every fixture', () => {
    assert.deepEqual(classifyOutputChanges([`${dist}styles.css`]), {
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
      assert.equal(
        result.everyFixture,
        `Compiled output that names no component class changed (${path}).`,
        path,
      )
      assert.deepEqual(result.moduleFiles, [`${dist}css/button.css`])
    }
  })

  it('treats the utilities module as a module file', () => {
    assert.deepEqual(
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
    assert.equal(
      classifyOutputChanges([`${dist}utilities.css`]).everyFixture,
      'The bundle changed with no module change.',
    )
  })

  it('names the first such path', () => {
    const result = classifyOutputChanges([
      `${dist}theme-default.css`,
      `${dist}css/base.css`,
    ])
    assert.match(result.everyFixture, /theme-default\.css/)
  })

  it('reports nothing for no paths', () => {
    assert.deepEqual(classifyOutputChanges([]), {
      moduleFiles: [],
      manifestChanged: false,
      everyFixture: null,
    })
  })
})
